import type { Completion, CompletionContext, CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { ifNotIn, snippetCompletion as snip } from "@codemirror/autocomplete";
import type { Extension } from "@codemirror/state";
import { pythonLanguage } from "@codemirror/lang-python";
import { javascriptLanguage, typescriptLanguage } from "@codemirror/lang-javascript";
import type { CodeLanguage } from "@/content/code/types";

/**
 * Extra autocomplete on top of what the language packages give (local names,
 * keywords, builtins, snippets): members after a dot (module members such as
 * heapq.heappush, otherwise common list/str/dict methods), and Python
 * snippets for the patterns the course teaches. Completion is by name, not by
 * type, so after a dot it offers common methods rather than only the ones a
 * value really has.
 */

const m = (label: string, detail?: string, info?: string): Completion => ({ label, type: "method", detail, info });
const f = (label: string, detail?: string, info?: string): Completion => ({ label, type: "function", detail, info });
const c = (label: string, detail?: string): Completion => ({ label, type: "class", detail });
const k = (label: string, detail?: string): Completion => ({ label, type: "constant", detail });

const PY_MODULES: Record<string, Completion[]> = {
  heapq: [f("heappush", "(heap, item)", "Push item, keeping the heap property. O(log n)."), f("heappop", "(heap)", "Pop and return the smallest item. O(log n)."), f("heapify", "(list)", "Turn a list into a heap in place. O(n)."), f("heappushpop", "(heap, item)"), f("heapreplace", "(heap, item)"), f("nlargest", "(k, iterable, key=None)"), f("nsmallest", "(k, iterable, key=None)")],
  bisect: [f("bisect_left", "(a, x)", "First index where x could be inserted keeping a sorted."), f("bisect_right", "(a, x)"), f("bisect", "(a, x)"), f("insort", "(a, x)"), f("insort_left", "(a, x)")],
  collections: [c("Counter", "(iterable)"), c("defaultdict", "(default_factory)"), c("deque", "(iterable, maxlen=None)"), c("OrderedDict"), f("namedtuple", "(name, fields)")],
  itertools: [f("accumulate"), f("chain"), f("combinations", "(iterable, r)"), f("permutations", "(iterable, r=None)"), f("product", "(*iterables, repeat=1)"), f("groupby"), f("count"), f("cycle"), f("islice"), f("pairwise"), f("zip_longest")],
  functools: [f("cache", "decorator", "Memoise a function: each argument tuple is computed once."), f("lru_cache", "(maxsize=128)"), f("reduce", "(function, iterable, initial)"), f("partial"), f("cmp_to_key"), f("wraps")],
  math: [f("sqrt"), f("floor"), f("ceil"), f("gcd"), f("lcm"), f("isqrt"), f("log"), f("log2"), f("log10"), f("exp"), f("sin"), f("cos"), f("tan"), f("atan2"), f("hypot"), f("factorial"), f("comb"), f("perm"), f("prod"), f("fsum"), k("pi"), k("e"), k("inf")],
  random: [f("random"), f("randint", "(a, b)"), f("choice"), f("shuffle"), f("sample"), f("uniform"), f("seed")],
  string: [k("ascii_lowercase"), k("ascii_uppercase"), k("ascii_letters"), k("digits"), k("punctuation")],
  time: [f("perf_counter"), f("time"), f("sleep")],
  json: [f("dumps"), f("loads")],
  re: [f("match"), f("search"), f("findall"), f("sub"), f("split"), f("compile"), f("fullmatch")],
};

const PY_METHODS: Completion[] = [
  // list
  m("append", "list", "Add one item to the end."), m("extend", "list"), m("insert", "list"), m("pop", "list / dict"), m("remove", "list / set"), m("sort", "list", "Sort in place; returns None."),
  m("reverse", "list"), m("index", "list / str"), m("count", "list / str"), m("copy", "list / dict / set"), m("clear", "list / dict / set"),
  // dict
  m("get", "dict", "d.get(key, default) — no KeyError."), m("items", "dict"), m("keys", "dict"), m("values", "dict"), m("setdefault", "dict"), m("update", "dict / set"), m("popitem", "dict"),
  // set
  m("add", "set"), m("discard", "set"), m("union", "set"), m("intersection", "set"), m("difference", "set"), m("issubset", "set"), m("issuperset", "set"),
  // str
  m("split", "str"), m("join", "str"), m("strip", "str"), m("lstrip", "str"), m("rstrip", "str"), m("lower", "str"), m("upper", "str"), m("title", "str"), m("replace", "str"),
  m("startswith", "str"), m("endswith", "str"), m("find", "str"), m("isdigit", "str"), m("isalpha", "str"), m("isalnum", "str"), m("isspace", "str"), m("format", "str"), m("zfill", "str"), m("center", "str"),
  // deque / Counter
  m("appendleft", "deque"), m("popleft", "deque"), m("rotate", "deque"), m("most_common", "Counter"),
  // nodes used in problems
  { label: "next", type: "property", detail: "ListNode" }, { label: "val", type: "property", detail: "ListNode / TreeNode" },
  { label: "left", type: "property", detail: "TreeNode" }, { label: "right", type: "property", detail: "TreeNode" },
];

const PY_EXTRA: Completion[] = [
  c("ListNode", "provided in problems"), c("TreeNode", "provided in problems"),
  ...Object.keys(PY_MODULES).map((name) => ({ label: name, type: "namespace", detail: "module" })),
  snip("for ${i} in range(${n}):\n\t${}", { label: "for range", detail: "loop over numbers", type: "keyword" }),
  snip("for ${i}, ${x} in enumerate(${items}):\n\t${}", { label: "for enumerate", detail: "index and value", type: "keyword" }),
  snip("[${x} for ${x} in ${items}]", { label: "list comprehension", detail: "[… for …]", type: "keyword" }),
  snip("{${k}: ${v} for ${k}, ${v} in ${pairs}}", { label: "dict comprehension", detail: "{…: … for …}", type: "keyword" }),
  snip("lo, hi = 0, len(${nums}) - 1\nwhile lo <= hi:\n\tmid = (lo + hi) // 2\n\t${}", { label: "binary search", detail: "template", type: "keyword" }),
  snip("from collections import deque\n\nqueue = deque([${start}])\nseen = {${start}}\nwhile queue:\n\tnode = queue.popleft()\n\t${}", { label: "bfs", detail: "template", type: "keyword" }),
  snip("if __name__ == \"__main__\":\n\t${}", { label: "main guard", type: "keyword" }),
  snip("print(f\"${}\")", { label: "print f-string", type: "function" }),
];

const JS_STATICS: Record<string, Completion[]> = {
  Math: [f("max"), f("min"), f("floor"), f("ceil"), f("round"), f("trunc"), f("abs"), f("sqrt"), f("pow"), f("random"), f("log2"), f("sign"), f("hypot"), k("PI"), k("E")],
  console: [f("log"), f("error"), f("warn"), f("table")],
  Object: [f("keys"), f("values"), f("entries"), f("fromEntries"), f("assign"), f("freeze")],
  Array: [f("from", "(iterable, mapFn)", "Array.from({ length: n }, (_, i) => i)"), f("isArray"), f("of")],
  Number: [f("isInteger"), f("parseInt"), f("parseFloat"), k("MAX_SAFE_INTEGER"), k("MIN_SAFE_INTEGER"), k("EPSILON")],
  JSON: [f("stringify"), f("parse")],
  String: [f("fromCharCode")],
};

const JS_METHODS: Completion[] = [
  m("push", "Array"), m("pop", "Array"), m("shift", "Array"), m("unshift", "Array"), m("slice", "Array / String"), m("splice", "Array"), m("concat", "Array / String"),
  m("map", "Array"), m("filter", "Array"), m("reduce", "Array"), m("forEach", "Array"), m("find", "Array"), m("findIndex", "Array"), m("some", "Array"), m("every", "Array"),
  m("includes", "Array / String"), m("indexOf", "Array / String"), m("join", "Array"), m("reverse", "Array"), m("sort", "Array", "Sorts in place. Numbers need (a, b) => a - b."), m("fill", "Array"), m("flat", "Array"), m("at", "Array / String"),
  m("split", "String"), m("trim", "String"), m("toLowerCase", "String"), m("toUpperCase", "String"), m("startsWith", "String"), m("endsWith", "String"), m("repeat", "String"), m("padStart", "String"), m("charCodeAt", "String"), m("replace", "String"), m("replaceAll", "String"),
  m("get", "Map"), m("set", "Map"), m("has", "Map / Set"), m("add", "Set"), m("delete", "Map / Set"), m("clear", "Map / Set"), m("keys", "Map / Set"), m("values", "Map / Set"), m("entries", "Map / Set"),
  { label: "length", type: "property", detail: "Array / String" }, { label: "size", type: "property", detail: "Map / Set" },
  { label: "next", type: "property", detail: "ListNode" }, { label: "val", type: "property", detail: "ListNode / TreeNode" },
  { label: "left", type: "property", detail: "TreeNode" }, { label: "right", type: "property", detail: "TreeNode" },
];

const JS_EXTRA: Completion[] = [
  c("ListNode", "provided in problems"), c("TreeNode", "provided in problems"), c("Map"), c("Set"),
  snip("for (let ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}", { label: "for i", detail: "counting loop", type: "keyword" }),
  snip("for (const ${x} of ${items}) {\n\t${}\n}", { label: "for of", detail: "loop over values", type: "keyword" }),
  snip("let lo = 0, hi = ${nums}.length - 1;\nwhile (lo <= hi) {\n\tconst mid = (lo + hi) >> 1;\n\t${}\n}", { label: "binary search", detail: "template", type: "keyword" }),
  snip("console.log(${});", { label: "log", detail: "console.log", type: "function" }),
];

function members(table: Record<string, Completion[]>, fallback: Completion[]): CompletionSource {
  return (ctx: CompletionContext): CompletionResult | null => {
    const before = ctx.matchBefore(/[\w$]+\.[\w$]*$/);
    if (!before) return null;
    const dot = before.text.indexOf(".");
    const owner = before.text.slice(0, dot);
    if (/^\d+$/.test(owner)) return null; // 3.14
    return { from: before.from + dot + 1, options: table[owner] ?? fallback, validFor: /^[\w$]*$/ };
  };
}

function words(list: Completion[]): CompletionSource {
  return (ctx: CompletionContext) => {
    const w = ctx.matchBefore(/[\w$]+$/);
    if (!w && !ctx.explicit) return null;
    if (ctx.matchBefore(/\.[\w$]*$/)) return null;
    return { from: w ? w.from : ctx.pos, options: list, validFor: /^[\w$]*$/ };
  };
}

const PY_SKIP = ["Comment", "String", "FormatString"];
const JS_SKIP = ["LineComment", "BlockComment", "String", "TemplateString"];

/** Language-data extensions that add these sources to the language's own. */
export function completionsFor(lang: CodeLanguage): Extension {
  if (lang === "python") {
    return [
      pythonLanguage.data.of({ autocomplete: ifNotIn(PY_SKIP, members(PY_MODULES, PY_METHODS)) }),
      pythonLanguage.data.of({ autocomplete: ifNotIn(PY_SKIP, words(PY_EXTRA)) }),
    ];
  }
  const language = lang === "typescript" ? typescriptLanguage : javascriptLanguage;
  return [language.data.of({ autocomplete: ifNotIn(JS_SKIP, members(JS_STATICS, JS_METHODS)) }), language.data.of({ autocomplete: ifNotIn(JS_SKIP, words(JS_EXTRA)) })];
}
