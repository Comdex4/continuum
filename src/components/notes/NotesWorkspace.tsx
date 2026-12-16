"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { api, ApiError } from "@/lib/client/api";
import type { NoteSummary } from "@/lib/notes/summary";
import { cardText } from "@/lib/notes/parse";
import { Markdown } from "@/components/Markdown";
import { useApp } from "@/components/shell/AppProvider";

interface Selected {
  id: number;
  title: string;
  body: string;
  tags: string[];
  conceptIds: string[];
  updatedAt: string;
  backlinks: { id: number; title: string }[];
  flashcards: { id: number; front: string; due: string }[];
}

interface Version {
  id: number;
  title: string;
  body: string;
  createdAt: string;
}

type Mode = "write" | "split" | "read";

const HELP: [string, string][] = [
  ["[[concept-id]]", "link a concept (type [[ for suggestions)"],
  ["[[Note title]]", "link another note"],
  ["{{c1::hidden}}", "cloze flashcard"],
  ["Q: … / A: …", "question–answer flashcard"],
  ["#tag", "tag"],
  ["$x^2$  $$…$$", "inline / display maths"],
];

export function NotesWorkspace({
  notes,
  selected,
  missingTitle,
  concepts,
}: {
  notes: NoteSummary[];
  selected: Selected | null;
  missingTitle: string | null;
  concepts: { id: string; title: string }[];
}) {
  const router = useRouter();
  const { setFocus } = useApp();
  const [filter, setFilter] = useState("");
  const [title, setTitle] = useState(selected?.title ?? "");
  const [body, setBody] = useState(selected?.body ?? "");
  const [meta, setMeta] = useState(selected);
  const [saveState, setSaveState] = useState<"saved" | "dirty" | "saving" | "error">("saved");
  const [mode, setMode] = useState<Mode>("split");
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [suggest, setSuggest] = useState<{ query: string; start: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ta = useRef<HTMLTextAreaElement>(null);
  const conceptTitle = useMemo(() => Object.fromEntries(concepts.map((c) => [c.id, c.title])), [concepts]);

  useEffect(() => {
    setFocus({ conceptId: meta?.conceptIds[0] ?? null });
  }, [meta, setFocus]);

  // ---- Autosave ---------------------------------------------------------------
  const save = useCallback(async () => {
    if (!selected) return;
    setSaveState("saving");
    try {
      const r = await api<{ note: Selected & { updatedAt: string }; backlinks: Selected["backlinks"]; flashcards: { id: number; front: string; due: string }[] }>(`/api/notes/${selected.id}`, {
        method: "PUT",
        body: { title: title.trim() || "Untitled", body },
      });
      setMeta({ ...r.note, backlinks: r.backlinks, flashcards: r.flashcards.map((c) => ({ id: c.id, front: c.front, due: c.due })) });
      if (r.note.title !== title) setTitle(r.note.title);
      setSaveState("saved");
      setError(null);
    } catch (e) {
      setSaveState("error");
      setError(e instanceof ApiError ? e.message : String(e));
    }
  }, [selected, title, body]);

  useEffect(() => {
    if (!selected || saveState !== "dirty") return;
    const t = setTimeout(save, 900);
    return () => clearTimeout(t);
  }, [selected, saveState, save]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (saveState === "dirty" || saveState === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveState]);

  const createNote = async (t?: string) => {
    try {
      const n = await api<{ id: number }>("/api/notes", { method: "POST", body: { title: t ?? "Untitled", body: "" } });
      router.push(`/notes/${n.id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    }
  };

  const remove = async () => {
    if (!selected || !confirm(`Delete “${title}”? Its flashcards are deleted too.`)) return;
    await api(`/api/notes/${selected.id}`, { method: "DELETE" });
    router.push("/notes");
    router.refresh();
  };

  // ---- Editing helpers --------------------------------------------------------
  const edit = (next: string, caret?: number) => {
    setBody(next);
    setSaveState("dirty");
    if (caret !== undefined)
      requestAnimationFrame(() => {
        ta.current?.focus();
        ta.current?.setSelectionRange(caret, caret);
      });
  };

  const wrap = (before: string, after: string, placeholder: string) => {
    const el = ta.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = body.slice(s, e) || placeholder;
    edit(body.slice(0, s) + before + sel + after + body.slice(e), s + before.length + sel.length);
  };

  const nextCloze = () => {
    const used = [...body.matchAll(/\{\{c(\d+)::/g)].map((m) => Number(m[1]));
    return (used.length ? Math.max(...used) : 0) + 1;
  };

  const onBodyChange = (v: string, caret: number) => {
    edit(v);
    const before = v.slice(0, caret);
    const m = before.match(/\[\[([^\]\n|]*)$/);
    setSuggest(m ? { query: m[1], start: caret - m[1].length } : null);
  };

  const suggestions = useMemo(() => {
    if (!suggest) return [];
    const q = suggest.query.toLowerCase();
    const cs = concepts.filter((c) => c.title.toLowerCase().includes(q) || c.id.includes(q)).slice(0, 6).map((c) => ({ insert: c.id, label: c.title, kind: "Concept" }));
    const ns = notes
      .filter((n) => n.id !== selected?.id && n.title.toLowerCase().includes(q))
      .slice(0, 4)
      .map((n) => ({ insert: n.title, label: n.title, kind: "Note" }));
    return [...cs, ...ns];
  }, [suggest, concepts, notes, selected]);

  const accept = (insert: string) => {
    if (!suggest || !ta.current) return;
    const caret = ta.current.selectionStart;
    const after = body.slice(caret).startsWith("]]") ? body.slice(caret + 2) : body.slice(caret);
    const next = body.slice(0, suggest.start) + insert + "]]" + after;
    setSuggest(null);
    edit(next, suggest.start + insert.length + 2);
  };

  const loadVersions = async () => {
    if (!selected) return;
    setVersions(await api<Version[]>(`/api/notes/${selected.id}/versions`));
  };

  const shown = notes.filter((n) => !filter.trim() || n.title.toLowerCase().includes(filter.toLowerCase()) || n.excerpt.toLowerCase().includes(filter.toLowerCase()) || n.tags.some((t) => t.includes(filter.toLowerCase().replace(/^#/, ""))));

  return (
    <div className="grid h-[calc(100dvh-3rem)] grid-cols-1 md:grid-cols-[270px_1fr] xl:grid-cols-[270px_1fr_290px]">
      {/* Note list */}
      <aside className="hidden min-h-0 flex-col border-r border-line md:flex">
        <div className="border-b border-line p-4">
          <div className="flex items-center justify-between">
            <p className="label">Notes · {notes.length}</p>
            <div className="flex gap-1">
              <a href="/api/notes/export" className="btn btn-ghost btn-sm" title="Download all notes as Markdown">
                Export
              </a>
              <button className="btn btn-sm" onClick={() => createNote()}>
                New
              </button>
            </div>
          </div>
          <input className="field mt-3 w-full" placeholder="Filter or #tag" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {shown.map((n) => (
            <li key={n.id}>
              <Link href={`/notes/${n.id}`} className={clsx("block border-b border-line px-4 py-3", n.id === selected?.id ? "bg-white/[0.05]" : "hover:bg-white/[0.02]")}>
                <p className={clsx("truncate text-[13.5px]", n.id === selected?.id ? "text-fg" : "text-fg-2")}>{n.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-fg-4">{n.excerpt || "Empty"}</p>
              </Link>
            </li>
          ))}
          {notes.length === 0 && <li className="px-4 py-6 text-[12.5px] leading-relaxed text-fg-4">No notes yet. Select any text in a lesson and choose “+ Note”, or create one here.</li>}
        </ul>
      </aside>

      {/* Editor */}
      <section className="flex min-h-0 min-w-0 flex-col">
        {selected ? (
          <>
            <div className="flex items-center gap-3 border-b border-line px-6 py-2.5">
              <div className="flex border border-line-2">
                {(["write", "split", "read"] as Mode[]).map((m) => (
                  <button key={m} className={clsx("mono px-2.5 py-1 text-[10.5px] tracking-[0.12em] uppercase", mode === m ? "bg-fg text-bg" : "text-fg-3 hover:text-fg")} onClick={() => setMode(m)}>
                    {m}
                  </button>
                ))}
              </div>
              <div className="hidden gap-1 sm:flex">
                <button className="btn btn-ghost btn-sm" onClick={() => wrap("[[", "]]", "concept")} title="Link (type [[ for suggestions)">
                  [[ ]]
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => wrap(`{{c${nextCloze()}::`, "}}", "hidden text")} title="Cloze deletion: becomes a flashcard">
                  Cloze
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => edit(`${body.trimEnd()}\n\nQ: \nA: `, body.trimEnd().length + 5)} title="Question/answer flashcard">
                  Q/A
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => wrap("$", "$", "x^2")} title="Inline maths">
                  ∑
                </button>
              </div>
              <span className={clsx("mono ml-auto text-[10.5px]", saveState === "error" ? "text-bad" : "text-fg-4")}>
                {saveState === "saved" ? "Saved" : saveState === "saving" ? "Saving…" : saveState === "dirty" ? "Editing" : "Not saved"}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={remove} title="Delete note">
                Delete
              </button>
            </div>
            {error && <p className="border-b border-line px-6 py-2 text-[12.5px] text-bad">{error}</p>}
            <div className="px-6 pt-6">
              {/* The visible title is an editable field; the heading keeps the page's outline for screen readers. */}
              <h1 className="sr-only">{title || "Untitled note"}</h1>
              <input
                className="display w-full bg-transparent text-4xl outline-none placeholder:text-fg-4"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setSaveState("dirty");
                }}
                placeholder="Untitled"
                aria-label="Note title"
              />
              {meta && meta.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {meta.tags.map((t) => (
                    <button key={t} className="chip" onClick={() => setFilter(`#${t}`)}>
                      #{t}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className={clsx("grid min-h-0 flex-1", mode === "split" && "lg:grid-cols-2")}>
              {mode !== "read" && (
                <div className="relative min-h-0">
                  <textarea
                    ref={ta}
                    className="h-full min-h-[50vh] w-full resize-none bg-transparent px-6 py-5 font-mono text-[13.5px] leading-[1.75] text-fg-2 outline-none"
                    value={body}
                    spellCheck
                    placeholder={"Start writing. Link concepts with [[, make flashcards with {{c1::cloze}}."}
                    onChange={(e) => onBodyChange(e.target.value, e.target.selectionStart)}
                    onKeyDown={(e) => {
                      if (suggest && suggestions.length && (e.key === "Enter" || e.key === "Tab")) {
                        e.preventDefault();
                        accept(suggestions[0].insert);
                      } else if (e.key === "Escape") setSuggest(null);
                    }}
                    aria-label="Note body"
                  />
                  {suggest && suggestions.length > 0 && (
                    <ul className="absolute top-4 right-6 z-10 w-72 border border-line-2 bg-bg-2 shadow-2xl">
                      <li className="label border-b border-line px-3 py-1.5 text-fg-4">Link to… · Enter</li>
                      {suggestions.map((s) => (
                        <li key={s.kind + s.insert}>
                          <button className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-white/[0.05]" onMouseDown={(e) => e.preventDefault()} onClick={() => accept(s.insert)}>
                            <span className="flex-1 truncate">{s.label}</span>
                            <span className="mono text-[10px] text-fg-4">{s.kind}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {mode !== "write" && (
                <div className={clsx("min-h-0 overflow-y-auto px-6 py-5", mode === "split" && "border-t border-line lg:border-t-0 lg:border-l")}>
                  {body.trim() ? <Markdown note>{body}</Markdown> : <p className="text-[13px] text-fg-4">Preview appears here.</p>}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="grid flex-1 place-items-center p-10">
            <div className="max-w-md text-center">
              {missingTitle ? (
                <>
                  <p className="label">Linked note doesn’t exist yet</p>
                  <h1 className="display mt-4 text-4xl">{missingTitle}</h1>
                  <button className="btn btn-primary mt-6" onClick={() => createNote(missingTitle)}>
                    Create it
                  </button>
                </>
              ) : (
                <>
                  <p className="label">Notes</p>
                  <h1 className="display mt-4 text-5xl">A second brain, linked to the first</h1>
                  <p className="mt-4 text-[14px] leading-relaxed text-fg-2">
                    Markdown notes that link to concepts and to each other. Cloze deletions and Q/A lines become spaced-repetition flashcards automatically.
                  </p>
                  <button className="btn btn-primary mt-6" onClick={() => createNote()}>
                    New note
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Inspector */}
      <aside className="hidden min-h-0 overflow-y-auto border-l border-line xl:block">
        {selected && meta ? (
          <div className="space-y-8 p-5">
            <div>
              <p className="label">Concepts · {meta.conceptIds.length}</p>
              {meta.conceptIds.length === 0 ? (
                <p className="mt-2 text-[12px] text-fg-4">Link one with [[ to connect this note to the universe.</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {meta.conceptIds.map((c) => (
                    <li key={c}>
                      <Link href={`/learn/${c}`} className="link text-[13px]">
                        {conceptTitle[c] ?? c}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="label">Backlinks · {meta.backlinks.length}</p>
              {meta.backlinks.length === 0 ? (
                <p className="mt-2 text-[12px] text-fg-4">No other note links here yet.</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {meta.backlinks.map((b) => (
                    <li key={b.id}>
                      <Link href={`/notes/${b.id}`} className="link text-[13px]">
                        {b.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="label">Flashcards · {meta.flashcards.length}</p>
              {meta.flashcards.length === 0 ? (
                <p className="mt-2 text-[12px] text-fg-4">Write {"{{c1::…}}"} or a Q:/A: pair.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {meta.flashcards.map((c) => (
                    <li key={c.id} className="border-l border-line-2 pl-2.5 text-[12px] leading-snug text-fg-3">
                      <span className="line-clamp-2">{cardText(c.front)}</span>
                      <span className="mono text-[10px] text-fg-4">due {new Date(c.due).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between">
                <p className="label">History</p>
                {!versions && (
                  <button className="link text-[11.5px]" onClick={loadVersions}>
                    Show versions
                  </button>
                )}
              </div>
              {versions && versions.length === 0 && <p className="mt-2 text-[12px] text-fg-4">Snapshots are kept as you edit (at most one every 5 minutes).</p>}
              {versions && versions.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {versions.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="mono text-fg-3">{new Date(v.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                      <button
                        className="link text-[11.5px]"
                        onClick={() => {
                          if (confirm("Replace the current text with this version? (The current text is kept as a version.)")) {
                            setTitle(v.title);
                            edit(v.body);
                          }
                        }}
                      >
                        Restore
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="border-t border-line pt-5">
              <p className="label">Syntax</p>
              <dl className="mt-2 space-y-1.5">
                {HELP.map(([k, v]) => (
                  <div key={k}>
                    <dt className="mono text-[11px] text-fg-2">{k}</dt>
                    <dd className="text-[11.5px] text-fg-4">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
