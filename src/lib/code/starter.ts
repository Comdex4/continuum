import type { ClassExercise, CodeLanguage, FunctionExercise, ProgramExercise, Signature, ValueType } from "@/content/code/types";
import type { Entry } from "./engine";

export function camel(s: string): string {
  return s.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

/** Name of a function or method in a given language. */
export function nameIn(lang: CodeLanguage, snake: string): string {
  return lang === "python" ? snake : camel(snake);
}

const PY: Record<ValueType, string> = {
  int: "int",
  float: "float",
  str: "str",
  bool: "bool",
  "int[]": "list[int]",
  "float[]": "list[float]",
  "str[]": "list[str]",
  "bool[]": "list[bool]",
  "int[][]": "list[list[int]]",
  "str[][]": "list[list[str]]",
  dict: "dict",
  any: "object",
  ListNode: "ListNode | None",
  TreeNode: "TreeNode | None",
  "ListNode[]": "list[ListNode | None]",
  void: "None",
};

const TS: Record<ValueType, string> = {
  int: "number",
  float: "number",
  str: "string",
  bool: "boolean",
  "int[]": "number[]",
  "float[]": "number[]",
  "str[]": "string[]",
  "bool[]": "boolean[]",
  "int[][]": "number[][]",
  "str[][]": "string[][]",
  dict: "Record<string, any>",
  any: "any",
  ListNode: "ListNode | null",
  TreeNode: "TreeNode | null",
  "ListNode[]": "(ListNode | null)[]",
  void: "void",
};

function usesNode(sig: Signature, type: "ListNode" | "TreeNode") {
  return [sig.returns, ...sig.params.map((p) => p.type)].some((t) => t.startsWith(type));
}

const PY_LIST = `# Definition provided:
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next
`;
const PY_TREE = `# Definition provided:
# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right
`;
const JS_LIST = `// Provided: class ListNode { constructor(val = 0, next = null) { this.val = val; this.next = next; } }
`;
const JS_TREE = `// Provided: class TreeNode { constructor(val = 0, left = null, right = null) { ... } }
`;

export function starterFor(ex: FunctionExercise, lang: CodeLanguage): string {
  const given = ex.starter?.[lang];
  if (given !== undefined) return given;
  const sig = ex.signature;
  const list = usesNode(sig, "ListNode");
  const tree = usesNode(sig, "TreeNode");
  if (lang === "python") {
    const params = sig.params.map((p) => `${p.name}: ${PY[p.type]}`).join(", ");
    return `${list ? PY_LIST + "\n" : ""}${tree ? PY_TREE + "\n" : ""}def ${sig.name}(${params}) -> ${PY[sig.returns]}:\n    # Write your solution here\n    pass\n`;
  }
  const name = camel(sig.name);
  const header = `${list ? JS_LIST : ""}${tree ? JS_TREE : ""}${list || tree ? "\n" : ""}`;
  if (lang === "typescript") {
    const params = sig.params.map((p) => `${camel(p.name)}: ${TS[p.type]}`).join(", ");
    return `${header}function ${name}(${params}): ${TS[sig.returns]} {\n  // Write your solution here\n}\n`;
  }
  const doc = [
    "/**",
    ...sig.params.map((p) => ` * @param {${TS[p.type]}} ${camel(p.name)}`),
    ` * @return {${TS[sig.returns]}}`,
    " */",
  ].join("\n");
  return `${header}${doc}\nfunction ${name}(${sig.params.map((p) => camel(p.name)).join(", ")}) {\n  // Write your solution here\n}\n`;
}

export function classStarter(ex: ClassExercise, lang: CodeLanguage): string {
  return ex.starter[lang] ?? ex.starter.javascript ?? ex.starter.python ?? "";
}

export function entryFor(ex: FunctionExercise | ClassExercise, lang: CodeLanguage): Entry {
  if (ex.type === "class") return { kind: "class", name: ex.className };
  return {
    kind: "function",
    name: nameIn(lang, ex.signature.name),
    params: ex.signature.params.map((p) => p.type),
    returns: ex.signature.returns,
    mutates: ex.mutates,
  };
}

/** Class test operations, renamed for the language (constructor keeps the class name). */
export function opsFor(ex: ClassExercise, lang: CodeLanguage, ops: string[]): string[] {
  return ops.map((op, i) => (i === 0 ? op : nameIn(lang, op)));
}

export function languagesOf(ex: { type: string; languages?: CodeLanguage[] }): CodeLanguage[] {
  if (ex.type === "function" || ex.type === "class") return ex.languages ?? ["python"];
  return ["python"];
}

/** The code a learner starts from: the authored starter (e.g. buggy code to fix) or one generated from the signature. */
export function initialCode(ex: FunctionExercise | ClassExercise | ProgramExercise, lang: CodeLanguage): string {
  if (ex.type === "program") return ex.starter;
  if (ex.type === "class") return classStarter(ex, lang);
  return ex.starter?.[lang] ?? starterFor(ex, lang);
}

/** Reference solution in a language (TypeScript falls back to the JavaScript one, which is valid TypeScript). */
export function referenceSolution(ex: FunctionExercise | ClassExercise | ProgramExercise, lang: CodeLanguage): string | undefined {
  if (ex.type === "program") return ex.solution;
  return ex.solutions[lang] ?? (lang === "typescript" ? ex.solutions.javascript : undefined);
}
