import type { AnswerSpec, ErrorType, Misconception, ProblemInstance } from "@/content/types";
import { evaluate, math, normalizeInput, parse } from "./math";
import { createRng, fmtPlain } from "./rng";

/**
 * Deterministic answer verification, independent of any language model.
 *
 * - Numeric answers: unit-aware (mathjs units), relative tolerance, and a
 *   classifier that recognises known misconceptions, sign errors, unit /
 *   order-of-magnitude errors, factor-of-two slips and rounding.
 * - Expression answers: equivalence by evaluating both expressions at random
 *   points (Schwartz–Zippel style identity testing), robust to any algebraic
 *   rearrangement.
 * - Choice answers: index comparison with per-option feedback.
 * - Free responses cannot be machine-verified; they are graded by an AI
 *   rubric when available, otherwise self-assessed against key ideas.
 */

export type LearnerResponse =
  | { type: "numeric"; text: string }
  | { type: "expression"; text: string }
  | { type: "choice"; index: number }
  | { type: "free"; text: string; selfScore?: number };

export interface VerifyResult {
  correct: boolean;
  /** 0–1. Free responses and multi-part answers can be partially correct. */
  score: number;
  errorType?: ErrorType;
  /** Feedback about the specific error. Describes the work, never the person. */
  message: string;
  /** True when the input couldn't be interpreted (not counted as an attempt). */
  invalid?: boolean;
  /** For free responses: needs AI or self grading. */
  needsGrading?: boolean;
}

export function verify(instance: ProblemInstance, response: LearnerResponse): VerifyResult {
  const spec = instance.answer;
  switch (spec.type) {
    case "numeric":
      if (response.type !== "numeric") return invalid("Expected a number.");
      return verifyNumeric(spec, response.text, instance.misconceptions);
    case "expression":
      if (response.type !== "expression") return invalid("Expected an expression.");
      return verifyExpression(spec, response.text, instance.misconceptions);
    case "choice":
      if (response.type !== "choice") return invalid("Expected a choice.");
      return verifyChoice(spec, response.index);
    case "free":
      if (response.type !== "free") return invalid("Expected a written answer.");
      if (typeof response.selfScore === "number") {
        const score = Math.max(0, Math.min(1, response.selfScore));
        return {
          correct: score >= 0.67,
          score,
          message: "Self-assessed against the key ideas.",
          errorType: score >= 0.67 ? undefined : "conceptual",
        };
      }
      return { correct: false, score: 0, message: "Awaiting grading.", needsGrading: true };
  }
}

function invalid(message: string): VerifyResult {
  return { correct: false, score: 0, message, invalid: true };
}

// ---------------------------------------------------------------------------
// Numeric
// ---------------------------------------------------------------------------

export interface ParsedQuantity {
  value: number;
  /** Whether the learner typed a unit. */
  hadUnit: boolean;
}

/**
 * Parse learner input into a number expressed in `unit`.
 * Throws an Error with a learner-facing message when impossible.
 */
export function parseQuantity(text: string, unit?: string): ParsedQuantity {
  const s = normalizeInput(text);
  if (!s) throw new Error("Enter a value.");
  let result: unknown;
  try {
    result = evaluate(s);
  } catch {
    throw new Error(`Couldn't read "${text}". Try a plain number like 12.5 or 1.2e5${unit ? `, optionally with a unit like ${unit}` : ""}.`);
  }
  if (typeof result === "number") {
    if (!Number.isFinite(result)) throw new Error("That value isn't finite.");
    return { value: result, hadUnit: false };
  }
  if (math.isUnit(result)) {
    const u = result;
    if (!unit) {
      // A dimensionless answer was expected; accept unitless-compatible values.
      const v = u.toNumber();
      return { value: v, hadUnit: true };
    }
    const target = math.unit(unit);
    if (!u.equalBase(target)) {
      const err = new Error(`The unit you used isn't compatible with ${unit}.`);
      (err as Error & { unitMismatch?: boolean }).unitMismatch = true;
      throw err;
    }
    return { value: u.toNumber(unit), hadUnit: true };
  }
  throw new Error(`Couldn't read "${text}" as a number.`);
}

function close(a: number, b: number, relTol: number, absTol = 0): boolean {
  const diff = Math.abs(a - b);
  return diff <= absTol || diff <= relTol * Math.max(Math.abs(a), Math.abs(b));
}

export function verifyNumeric(
  spec: Extract<AnswerSpec, { type: "numeric" }>,
  text: string,
  misconceptions: Misconception[] = [],
): VerifyResult {
  let parsed: ParsedQuantity;
  try {
    parsed = parseQuantity(text, spec.unit);
  } catch (e) {
    const err = e as Error & { unitMismatch?: boolean };
    if (err.unitMismatch) {
      return {
        correct: false,
        score: 0,
        errorType: "unit",
        message: `${err.message} Check what physical quantity the question asks for.`,
      };
    }
    return invalid(err.message);
  }
  const relTol = spec.relTol ?? 0.01;
  const absTol = spec.absTol ?? 0;
  const u = parsed.value;
  const v = spec.value;

  if (close(u, v, relTol, absTol)) {
    return { correct: true, score: 1, message: "Correct." };
  }
  return { correct: false, score: 0, ...classifyNumericError(u, v, relTol, misconceptions) };
}

/** Classify a wrong numeric answer `u` against the correct value `v`. */
export function classifyNumericError(
  u: number,
  v: number,
  relTol: number,
  misconceptions: Misconception[] = [],
): { errorType: ErrorType; message: string } {
  for (const m of misconceptions) {
    if (typeof m.value === "number" && close(u, m.value, Math.max(relTol, 0.005))) {
      return { errorType: m.errorType, message: m.message };
    }
  }
  if (v !== 0 && close(-u, v, relTol)) {
    return {
      errorType: "sign",
      message: "The magnitude is right but the sign is wrong. Check the direction convention and any subtraction order.",
    };
  }
  if (u !== 0 && v !== 0 && Math.sign(u) === Math.sign(v)) {
    const ratio = u / v;
    const k = Math.round(Math.log10(Math.abs(ratio)));
    if (k !== 0 && Math.abs(k) <= 9 && close(Math.abs(ratio), Math.pow(10, k), relTol * 2)) {
      return {
        errorType: "unit",
        message: `Your answer is off by a factor of 10${superscript(k)}, which usually means a unit conversion was missed (cm→m, kPa→Pa, g→kg, mm²→m²).`,
      };
    }
    if (close(ratio, 2, relTol) || close(ratio, 0.5, relTol)) {
      return {
        errorType: "algebraic",
        message: `Your answer is ${ratio > 1 ? "twice" : "half"} the correct value. Look for a dropped or extra factor of 2 (for example the ½ in ½ρv²).`,
      };
    }
    if (close(ratio, ratio > 1 ? 4 : 0.25, relTol)) {
      return {
        errorType: "algebraic",
        message: "Your answer is off by a factor of 4, often a squared factor of 2: check where a diameter was used in place of a radius, or a speed was squared.",
      };
    }
    if (close(u, v, 0.05)) {
      return {
        errorType: "rounding",
        message: `Very close (within 5%) but outside tolerance. Carry more significant figures through intermediate steps. Expected ≈ ${fmtPlain(v, 4)}.`,
      };
    }
  }
  return {
    errorType: "unknown",
    message: "Not correct, and it doesn't match a common slip. Work through the hints, or ask the tutor to check your reasoning.",
  };
}

function superscript(k: number): string {
  const map: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  return String(k).split("").map((ch) => map[ch] ?? ch).join("");
}

// ---------------------------------------------------------------------------
// Expressions
// ---------------------------------------------------------------------------

type Compiled = { evaluate: (scope: Record<string, number>) => unknown };

function compileExpr(text: string, variables: string[]): Compiled {
  const s = normalizeInput(text);
  const node = parse(s);
  const allowed = new Set([...variables, "pi", "e"]);
  const unknown = new Set<string>();
  node.traverse((n, _path, parent) => {
    if (math.isSymbolNode(n)) {
      const isFnName = parent && math.isFunctionNode(parent) && parent.fn === n;
      if (!isFnName && !allowed.has(n.name)) unknown.add(n.name);
    }
  });
  if (unknown.size) {
    throw new Error(`Unknown symbol${unknown.size > 1 ? "s" : ""}: ${[...unknown].join(", ")}. Use only ${variables.join(", ")}.`);
  }
  return node.compile();
}

function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  return NaN;
}

export function expressionsEquivalent(
  a: string,
  b: string,
  variables: string[],
  options: { domain?: Record<string, [number, number]>; upToConstant?: boolean; samples?: number } = {},
): { equivalent: boolean; negated: boolean; constantOffset: boolean } {
  const ca = compileExpr(a, variables);
  const cb = compileExpr(b, variables);
  const rng = createRng(0x5eed);
  const samples = options.samples ?? 12;
  let valid = 0;
  let same = 0;
  let neg = 0;
  const diffs: number[] = [];
  for (let i = 0; i < samples * 4 && valid < samples; i++) {
    const scope: Record<string, number> = {};
    for (const v of variables) {
      const [lo, hi] = options.domain?.[v] ?? [0.5, 3];
      scope[v] = lo + rng.next() * (hi - lo);
    }
    const x = toNumber(ca.evaluate(scope));
    const y = toNumber(cb.evaluate(scope));
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    valid++;
    if (close(x, y, 1e-6, 1e-9)) same++;
    if (close(x, -y, 1e-6, 1e-9) && Math.abs(y) > 1e-9) neg++;
    diffs.push(x - y);
  }
  if (valid < Math.min(4, samples)) return { equivalent: false, negated: false, constantOffset: false };
  const constantOffset =
    diffs.length > 1 && diffs.every((d) => close(d, diffs[0], 1e-6, 1e-9)) && Math.abs(diffs[0]) > 1e-9;
  return {
    equivalent: same === valid || (!!options.upToConstant && constantOffset),
    negated: neg === valid,
    constantOffset,
  };
}

export function verifyExpression(
  spec: Extract<AnswerSpec, { type: "expression" }>,
  text: string,
  misconceptions: Misconception[] = [],
): VerifyResult {
  if (!text.trim()) return invalid("Enter an expression.");
  let result;
  try {
    result = expressionsEquivalent(text, spec.expr, spec.variables, {
      domain: spec.domain,
      upToConstant: spec.upToConstant,
    });
  } catch (e) {
    return invalid((e as Error).message || "Couldn't read that expression.");
  }
  if (result.equivalent) return { correct: true, score: 1, message: "Correct: equivalent to the expected expression." };

  for (const m of misconceptions) {
    if (typeof m.value !== "string") continue;
    try {
      if (expressionsEquivalent(text, m.value, spec.variables, { domain: spec.domain }).equivalent) {
        return { correct: false, score: 0, errorType: m.errorType, message: m.message };
      }
    } catch {
      /* ignore malformed misconception */
    }
  }
  if (result.negated) {
    return { correct: false, score: 0, errorType: "sign", message: "Your expression is the negative of the correct one. Check signs." };
  }
  if (result.constantOffset) {
    return {
      correct: false,
      score: 0,
      errorType: "arithmetic",
      message: "Your expression differs from the correct one by a constant. Check constant terms.",
    };
  }
  return {
    correct: false,
    score: 0,
    errorType: "unknown",
    message: "Not equivalent to the expected expression. Check each step, or open a hint.",
  };
}

// ---------------------------------------------------------------------------
// Choice
// ---------------------------------------------------------------------------

export function verifyChoice(spec: Extract<AnswerSpec, { type: "choice" }>, index: number): VerifyResult {
  if (index < 0 || index >= spec.options.length) return invalid("Choose an option.");
  if (index === spec.correctIndex) {
    return { correct: true, score: 1, message: spec.optionFeedback?.[index] ?? "Correct." };
  }
  return {
    correct: false,
    score: 0,
    errorType: spec.optionErrorTypes?.[index] ?? "conceptual",
    message: spec.optionFeedback?.[index] ?? "Not this one.",
  };
}

/** Learner-facing rendering of the correct answer (for after an attempt). */
export function describeAnswer(spec: AnswerSpec): string {
  switch (spec.type) {
    case "numeric":
      return `${fmtPlain(spec.value, 4)}${spec.unit ? ` ${spec.unit}` : ""}`;
    case "expression":
      return spec.expr;
    case "choice":
      return spec.options[spec.correctIndex];
    case "free":
      return spec.modelAnswer;
  }
}
