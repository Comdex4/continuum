import { CONCEPT_BY_ID } from "@/content/graph";

/**
 * Note syntax (a superset of Markdown, compatible with Obsidian-style vaults):
 *
 *   [[concept-id]] or [[concept-id|label]]   link to a concept (star)
 *   [[Note title]]                            link to another note
 *   {{c1::hidden text}} / {{c1::text::hint}}  cloze deletion → flashcard
 *   Q: question  (next line)  A: answer        question/answer flashcard
 *   #tag                                       tag
 *   $…$ / $$…$$                                LaTeX
 */

export interface ParsedLink {
  target: string;
  label: string;
  kind: "concept" | "note";
}

export interface ParsedCard {
  key: string;
  front: string;
  back: string;
}

const LINK_RE = /\[\[([^\]|]+?)(?:\|([^\]]+))?\]\]/g;
const CLOZE_RE = /\{\{c(\d+)::([\s\S]+?)(?:::([^}]*))?\}\}/g;

export function parseLinks(body: string): ParsedLink[] {
  const out: ParsedLink[] = [];
  for (const m of body.matchAll(LINK_RE)) {
    const target = m[1].trim();
    const isConcept = !!CONCEPT_BY_ID[target];
    out.push({
      target,
      label: (m[2] ?? (isConcept ? CONCEPT_BY_ID[target].title : target)).trim(),
      kind: isConcept ? "concept" : "note",
    });
  }
  return out;
}

export function parseTags(body: string): string[] {
  const withoutCode = body.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
  const tags = new Set<string>();
  for (const m of withoutCode.matchAll(/(^|\s)#([a-zA-Z][\w-/]*)/g)) tags.add(m[2].toLowerCase());
  return [...tags];
}

/** Render a cloze line with one deletion hidden and the others revealed. */
function clozeFront(text: string, key: string): string {
  return text.replace(CLOZE_RE, (_, n: string, answer: string, hint?: string) =>
    `c${n}` === key ? `[${hint?.trim() || "…"}]` : answer,
  );
}

function clozeReveal(text: string): string {
  return text.replace(CLOZE_RE, (_, __, answer: string) => `**${answer}**`);
}

export function parseCards(body: string): ParsedCard[] {
  const cards: ParsedCard[] = [];
  const seen = new Set<string>();
  // Cloze cards: the context is the paragraph containing the deletion.
  const paragraphs = body.split(/\n\s*\n/);
  for (const para of paragraphs) {
    const keys = [...para.matchAll(CLOZE_RE)].map((m) => `c${m[1]}`);
    for (const key of keys) {
      if (seen.has(key)) continue;
      seen.add(key);
      cards.push({ key, front: clozeFront(para.trim(), key), back: clozeReveal(para.trim()) });
    }
  }
  // Q/A cards.
  const lines = body.split("\n");
  let qa = 0;
  for (let i = 0; i < lines.length; i++) {
    const q = lines[i].match(/^\s*Q:\s*(.+)$/);
    if (!q) continue;
    const answer: string[] = [];
    let j = i + 1;
    if (j < lines.length && /^\s*A:/.test(lines[j])) {
      answer.push(lines[j].replace(/^\s*A:\s*/, ""));
      j++;
      while (j < lines.length && lines[j].trim() && !/^\s*Q:/.test(lines[j])) answer.push(lines[j++]);
    }
    if (answer.length) {
      qa++;
      cards.push({ key: `qa${qa}`, front: q[1].trim(), back: answer.join("\n").trim() });
    }
  }
  return cards;
}

/** Replace note syntax with Markdown the renderer understands. */
export function noteToMarkdown(body: string): string {
  return body
    .replace(CLOZE_RE, (_, __, answer: string) => `**${answer}**`)
    .replace(LINK_RE, (_, target: string, label?: string) => {
      const t = target.trim();
      if (CONCEPT_BY_ID[t]) return `[${(label ?? CONCEPT_BY_ID[t].title).trim()}](#concept:${t})`;
      return `[${(label ?? t).trim()}](#note:${encodeURIComponent(t)})`;
    })
    // Q:/A: flashcard lines render as a small labelled pair.
    .replace(/^Q:\s*(.*)$/gm, "**Q** $1  ")
    .replace(/^A:\s*(.*)$/gm, "**A** $1");
}

/** Plain-text preview of a card side (links and emphasis flattened). */
export function cardText(s: string): string {
  return s
    .replace(LINK_RE, (_, target: string, label?: string) => (label ?? CONCEPT_BY_ID[target.trim()]?.title ?? target).trim())
    .replace(/\*\*/g, "");
}

/** Concept links in authored content: same [[id|label]] syntax. */
export function linkConcepts(markdown: string): string {
  return markdown.replace(LINK_RE, (whole, target: string, label?: string) => {
    const t = target.trim();
    if (!CONCEPT_BY_ID[t]) return label ?? t;
    return `[${(label ?? CONCEPT_BY_ID[t].title).trim()}](#concept:${t})`;
  });
}
