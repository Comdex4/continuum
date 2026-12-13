import { route } from "@/lib/server/api";
import { CONCEPTS, COURSE_BY_ID } from "@/content/graph";
import { listNotes } from "@/lib/server/notes";
import { searchDocuments } from "@/lib/server/documents";
import { rankChunks, excerpt } from "@/lib/documents/text";

/** Global search across concepts, notes and documents. */
export const GET = route(async (req, { userId }) => {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return { concepts: [], notes: [], documents: [] };
  const ql = q.toLowerCase();
  const concepts = CONCEPTS.map((c) => {
    let s = 0;
    const t = c.title.toLowerCase();
    if (t === ql) s += 10;
    else if (t.startsWith(ql)) s += 6;
    else if (t.includes(ql)) s += 4;
    if (c.keywords.some((k) => k.toLowerCase().includes(ql))) s += 2;
    if (c.summary.toLowerCase().includes(ql)) s += 1;
    return { id: c.id, title: c.title, course: COURSE_BY_ID[c.course].name, summary: c.summary, score: s };
  })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  const notes = await listNotes(userId);
  const noteHits = rankChunks(
    notes.map((n) => ({ id: n.id, title: n.title, text: `${n.title}\n${n.body}` })),
    q,
    6,
  ).map((n) => ({ id: n.id, title: n.title, excerpt: excerpt(n.text, q, 160) }));
  const docs = (await searchDocuments(userId, q, undefined, 6)).map((d) => ({ ...d, text: excerpt(d.text, q, 200) }));
  return { concepts, notes: noteHits, documents: docs };
});
