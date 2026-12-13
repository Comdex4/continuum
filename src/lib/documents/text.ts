import { CONCEPTS } from "@/content/graph";

/** Pure text utilities for the library: chunking, lexical search, concept detection. */

export interface Chunk {
  page: number;
  idx: number;
  text: string;
}

const TARGET = 1100;

/**
 * Reflow text extracted from a PDF page. Extraction yields one line per
 * printed line, so sentences break wherever the page wrapped. A line is joined
 * to the previous one when the previous line runs (nearly) the full measure
 * without ending a sentence, or when it starts in lower case; everything else
 * starts a new paragraph. Hyphenated line breaks are repaired.
 */
export function reflowPdfText(text: string): string {
  const lines = text.split("\n").map((l) => l.trim()).filter((l, i, a) => l.length > 0 || (i > 0 && a[i - 1].length > 0));
  const lengths = lines.filter(Boolean).map((l) => l.length).sort((a, b) => a - b);
  if (lengths.length < 3) return text.trim();
  const measure = lengths[Math.floor(lengths.length * 0.9)];
  const paragraphs: string[] = [];
  let cur = "";
  let prev = "";
  for (const line of lines) {
    if (!line) {
      if (cur) paragraphs.push(cur);
      cur = prev = "";
      continue;
    }
    const continues =
      !!prev &&
      (/^[a-z(,;]/.test(line) || (prev.length >= measure * 0.72 && !/[.!?:"”)]$/.test(prev)));
    if (!continues) {
      if (cur) paragraphs.push(cur);
      cur = line;
    } else if (/[a-z]-$/.test(prev) && /^[a-z]/.test(line)) {
      cur += line; // "skin-" + "friction"
    } else {
      cur += " " + line;
    }
    prev = line;
  }
  if (cur) paragraphs.push(cur);
  return paragraphs.join("\n\n");
}

export function chunkPages(pages: string[]): Chunk[] {
  const out: Chunk[] = [];
  pages.forEach((raw, p) => {
    const text = raw.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (!text) return;
    // Pieces are paragraphs, or sentences of an over-long paragraph; paragraph breaks survive in the stored text.
    const pieces: { text: string; sep: string }[] = [];
    for (const para of text.split(/\n\s*\n/)) {
      const sentences = para.length > TARGET ? para.split(/(?<=[.!?])\s+(?=[A-Z])/) : [para];
      sentences.forEach((t, i) => pieces.push({ text: t, sep: i === 0 ? "\n\n" : " " }));
    }
    let buf = "";
    let idx = 0;
    for (const piece of pieces) {
      if (buf && buf.length + piece.text.length > TARGET) {
        out.push({ page: p + 1, idx: idx++, text: buf.trim() });
        buf = "";
      }
      buf += (buf ? piece.sep : "") + piece.text;
    }
    if (buf.trim()) out.push({ page: p + 1, idx: idx++, text: buf.trim() });
  });
  return out;
}

/** Split plain text into pseudo-pages so citations still point somewhere useful. */
export function paginateText(text: string, pageChars = 3000): string[] {
  const pages: string[] = [];
  let rest = text;
  while (rest.length > pageChars) {
    let cut = rest.lastIndexOf("\n\n", pageChars);
    if (cut < pageChars * 0.5) cut = rest.lastIndexOf(". ", pageChars) + 1;
    if (cut <= 0) cut = pageChars;
    pages.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest.trim()) pages.push(rest);
  return pages;
}

const STOP = new Set(
  "the a an and or of to in on for is are was were be by with as at from that this it its into than then there their these those which what when where how why can do does not no but if so we you i".split(
    " ",
  ),
);

export function terms(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map((t) => t.replace(/(ies|es|s)$/, (m) => (m === "ies" ? "y" : "")));
}

/** BM25 over chunks. Good enough for single-user libraries; see ARCHITECTURE.md for the pgvector path. */
export function rankChunks<T extends { text: string }>(chunks: T[], query: string, limit = 6): (T & { score: number })[] {
  const q = [...new Set(terms(query))];
  if (!q.length || !chunks.length) return [];
  const docs = chunks.map((c) => terms(c.text));
  const avg = docs.reduce((s, d) => s + d.length, 0) / docs.length;
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docs.length;
  const k1 = 1.4;
  const b = 0.75;
  const scored = chunks.map((c, i) => {
    const d = docs[i];
    const tf = new Map<string, number>();
    for (const t of d) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const t of q) {
      const f = tf.get(t);
      if (!f) continue;
      const idf = Math.log(1 + (N - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
      score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.length) / avg));
    }
    // Phrase bonus.
    if (c.text.toLowerCase().includes(query.toLowerCase().trim())) score *= 1.5;
    return { ...c, score };
  });
  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Concepts a document discusses, by keyword frequency. */
export function detectConcepts(text: string, limit = 12): { conceptId: string; hits: number }[] {
  const lower = text.toLowerCase();
  const out: { conceptId: string; hits: number }[] = [];
  for (const c of CONCEPTS) {
    let hits = 0;
    for (const k of [c.title, ...c.keywords]) {
      const kl = k.toLowerCase();
      if (kl.length < 4) continue;
      let from = 0;
      while ((from = lower.indexOf(kl, from)) !== -1) {
        hits++;
        from += kl.length;
        if (hits > 50) break;
      }
    }
    if (hits >= 2) out.push({ conceptId: c.id, hits });
  }
  return out.sort((a, b) => b.hits - a.hits).slice(0, limit);
}

export function excerpt(text: string, query: string, len = 240): string {
  const q = terms(query);
  const lower = text.toLowerCase();
  let at = -1;
  for (const t of q) {
    at = lower.indexOf(t);
    if (at >= 0) break;
  }
  const start = Math.max(0, at - len / 3);
  const s = text.slice(start, start + len).trim();
  return (start > 0 ? "…" : "") + s + (start + len < text.length ? "…" : "");
}

/** A document title: a Markdown heading, else a title-like first line, else the file name. */
export function guessTitle(filename: string, firstPage: string): string {
  const heading = firstPage.match(/^\s*#\s+(.{3,120})$/m);
  if (heading) return heading[1].trim();
  // A short first line that reads like a title (as PDFs usually begin).
  const first = firstPage.trim().split("\n")[0]?.trim() ?? "";
  if (first.length >= 4 && first.length <= 90 && !/[.,;]$/.test(first) && /[A-Za-z]/.test(first)) return first;
  return filename.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Untitled document";
}
