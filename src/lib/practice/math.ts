import { all, create, type MathJsInstance } from "mathjs";

/**
 * A restricted mathjs instance for evaluating learner input.
 * Following mathjs' security guidance, functions that could redefine the
 * environment or parse/evaluate nested strings are disabled.
 */
export const math: MathJsInstance = create(all, { number: "number" });

const disabled = (name: string) => () => {
  throw new Error(`Function ${name} is disabled`);
};

const limitedEvaluate = math.evaluate.bind(math);
const limitedParse = math.parse.bind(math);

math.import(
  {
    // Learners write the natural log as ln(x); mathjs calls it log(x).
    ln: (x: number) => Math.log(x),
    import: disabled("import"),
    createUnit: disabled("createUnit"),
    reviver: disabled("reviver"),
    evaluate: disabled("evaluate"),
    parse: disabled("parse"),
    simplify: disabled("simplify"),
    derivative: disabled("derivative"),
    resolve: disabled("resolve"),
  },
  { override: true },
);

export { limitedEvaluate as evaluate, limitedParse as parse };

const UNIT_ALIASES: [RegExp, string][] = [
  [/\bkpa\b/gi, "kPa"],
  [/\bmpa\b/g, "MPa"],
  [/\bpa\b/g, "Pa"],
  [/\bkn\b/g, "kN"],
  [/\bn\b(?!\w)/g, "N"],
  [/\bsec\b/g, "s"],
  // "5 min" would otherwise parse as a call to the min() function.
  [/\bmins?\b(?!\s*\()/g, "minute"],
  [/\bhrs?\b/g, "hour"],
  [/\bm\/sec\b/g, "m/s"],
  [/\bm3\/s\b/g, "m^3/s"],
  [/\bm2\b/g, "m^2"],
  [/\bm3\b/g, "m^3"],
  [/\bkg\/m3\b/g, "kg/m^3"],
  // "25 1/s" would otherwise read as two juxtaposed numbers.
  [/(\d|\))\s+1\s*\/\s*(?=[a-zA-Z])/g, "$1 / "],
  [/\bdeg\b/g, "deg"],
  [/°/g, " deg"],
];

/** Normalise typographic characters and common unit spellings in learner input. */
export function normalizeInput(raw: string): string {
  let s = raw.trim();
  s = s
    .replace(/[×·⋅]/g, "*")
    .replace(/[−–—]/g, "-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/√/g, "sqrt")
    .replace(/π/g, "pi")
    .replace(/μ/g, "u")
    .replace(/(\d),(\d{3})(?!\d)/g, "$1$2");
  // "1.2 x 10^5" → "1.2 * 10^5"
  s = s.replace(/(\d)\s*[xX]\s*10\s*\^/g, "$1 * 10^");
  for (const [re, rep] of UNIT_ALIASES) s = s.replace(re, rep);
  return s;
}
