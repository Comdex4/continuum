/**
 * Split lesson Markdown into prose and runnable examples. A fenced block
 * opened with ```python becomes an editable, runnable example; adding the
 * word "error" (```python error) marks an example that fails on purpose.
 */
export type Segment = { type: "md"; text: string } | { type: "code"; code: string; expectError: boolean };

const FENCE = /```(python|javascript)([^\n]*)\n([\s\S]*?)```/g;

export function splitRunnable(body: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of body.matchAll(FENCE)) {
    const before = body.slice(last, m.index);
    if (before.trim()) out.push({ type: "md", text: before });
    out.push({ type: "code", code: m[3].replace(/\n$/, ""), expectError: /\berror\b/.test(m[2]) });
    last = m.index! + m[0].length;
  }
  const rest = body.slice(last);
  if (rest.trim()) out.push({ type: "md", text: rest });
  return out;
}

/** Feed for examples that call input(): a sensible default the learner can edit. */
export function defaultStdin(code: string): string {
  const n = (code.match(/input\(/g) ?? []).length;
  if (!n) return "";
  return ["Ada", "42", "7", "3", "5"].slice(0, n).join("\n") + "\n";
}
