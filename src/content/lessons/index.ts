import type { Lesson, ProblemTemplate } from "../types";
import * as derivative from "./derivative";
import * as partialDerivative from "./partial-derivative";
import * as densityPressure from "./fluid-density-pressure";
import * as hydrostatic from "./hydrostatic-pressure";
import * as continuity from "./continuity-equation";
import * as bernoulli from "./bernoulli";
import * as viscosity from "./viscosity";
import * as reynolds from "./reynolds-number";
import * as lift from "./airfoil-lift";
import * as algebra from "./algebraic-manipulation";
import * as exponents from "./exponents-logarithms";
import * as trig from "./trigonometry";
import * as units from "./units-dimensions";
import * as functions from "./functions-graphs";
import * as rate from "./rate-of-change";
import * as vectors from "./vectors-basics";
import * as dot from "./dot-product";
import * as cross from "./cross-product";
import * as limits from "./limits";
import * as diffRules from "./differentiation-rules";
import * as linApprox from "./linear-approximation";

/**
 * Authored lessons: the fully developed section of the demonstration course.
 * Every concept here has a 10-stage lesson, problem templates with
 * misconception models, and an interactive instrument.
 */
const MODULES = [algebra, exponents, trig, units, functions, rate, vectors, dot, cross, limits, derivative, diffRules, linApprox, partialDerivative, densityPressure, hydrostatic, continuity, bernoulli, viscosity, reynolds, lift];

export const LESSONS: Record<string, Lesson> = Object.fromEntries(MODULES.map((m) => [m.lesson.conceptId, m.lesson]));

export const TEMPLATES: ProblemTemplate[] = MODULES.flatMap((m) => m.templates);

export const TEMPLATE_BY_ID: Record<string, ProblemTemplate> = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

export function templatesFor(conceptId: string): ProblemTemplate[] {
  return TEMPLATES.filter((t) => t.conceptId === conceptId);
}

export function hasLesson(conceptId: string): boolean {
  return conceptId in LESSONS;
}

export function lessonMinutes(): Record<string, number> {
  return Object.fromEntries(Object.values(LESSONS).map((l) => [l.conceptId, l.minutes]));
}
