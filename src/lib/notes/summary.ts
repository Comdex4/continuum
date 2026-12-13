export interface NoteSummary {
  id: number;
  title: string;
  folder: string;
  tags: string[];
  excerpt: string;
  updatedAt: string;
}

export function toSummary(n: { id: number; title: string; folder: string; tags: string[]; body: string; updatedAt: Date }): NoteSummary {
  const plain = n.body
    .replace(/\{\{c\d+::([\s\S]+?)(?:::[^}]*)?\}\}/g, "$1")
    .replace(/\[\[([^\]|]+?)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b ?? a)
    .replace(/[#>*_`$]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return { id: n.id, title: n.title, folder: n.folder, tags: n.tags, excerpt: plain.slice(0, 120), updatedAt: n.updatedAt.toISOString() };
}
