import { CONCEPT_BY_ID, COURSE_BY_ID } from "../graph";
import type { ClassExercise, CodeExercise, CodeLesson, FunctionExercise } from "./types";
import * as foundations from "./python/foundations";
import * as data from "./python/data";
import * as practice from "./python/practice";
import * as scientific from "./python/scientific";
import * as algoCore from "./algorithms/core";
import * as algoStructures from "./algorithms/structures";
import * as algoAdvanced from "./algorithms/advanced";
// Batch V: pandas, SymPy and scikit-learn
import * as pandasCourse from "./python/pandas";
import * as sympyCourse from "./python/sympy";
import * as sklearnCourse from "./python/sklearn";
// Batch W: CFD in Python
import * as cfdCourse from "./python/cfd";

/**
 * Index of coding content. Each module exports `lessons` and `exercises`.
 */
const MODULES: { lessons: CodeLesson[]; exercises: CodeExercise[] }[] = [foundations, data, practice, scientific, algoCore, algoStructures, algoAdvanced, /* Batch V */ pandasCourse, sympyCourse, sklearnCourse, /* Batch W */ cfdCourse];

export const CODE_LESSONS: Record<string, CodeLesson> = Object.fromEntries(MODULES.flatMap((m) => m.lessons).map((l) => [l.conceptId, l]));

export const CODE_EXERCISES: CodeExercise[] = MODULES.flatMap((m) => m.exercises);

export const EXERCISE_BY_ID: Record<string, CodeExercise> = Object.fromEntries(CODE_EXERCISES.map((e) => [e.id, e]));

const PROGRAMMING_COURSES = new Set(["py-foundations", "py-data", "py-practice", "sci-python", "algorithms", /* Batch V */ "pandas-data", "sympy-maths", "sklearn-ml", /* Batch W */ "cfd-python"]);

/** Concepts taught in the coding workspace rather than the maths/physics lesson player. */
export function isCodeConcept(conceptId: string): boolean {
  const c = CONCEPT_BY_ID[conceptId];
  return !!c && PROGRAMMING_COURSES.has(c.course) && COURSE_BY_ID[c.course]?.subject === "programming";
}

export function exercisesFor(conceptId: string): CodeExercise[] {
  return CODE_EXERCISES.filter((e) => e.conceptId === conceptId);
}

/** Exercises that count as practice for a concept: anything you write code for. */
export function practiceExercisesFor(conceptId: string): CodeExercise[] {
  return exercisesFor(conceptId).filter((e) => e.type === "function" || e.type === "class" || e.type === "program");
}

/** The problem set: algorithm problems, solvable in several languages. */
export const PROBLEM_SET: (FunctionExercise | ClassExercise)[] = CODE_EXERCISES.filter(
  (e): e is FunctionExercise | ClassExercise => (e.type === "function" || e.type === "class") && CONCEPT_BY_ID[e.conceptId]?.course === "algorithms",
);
