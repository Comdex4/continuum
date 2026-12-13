"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import clsx from "clsx";
import { stream, formatCost } from "@/lib/client/api";
import { addToNotes } from "@/lib/client/notes";
import { CONCEPTS, CONCEPT_BY_ID } from "@/content/graph";
import { EXPLAIN_ACTION_LIST, type ExplainActionId } from "@/lib/shared/tutor-modes";
import { Markdown } from "../Markdown";
import { useApp } from "./AppProvider";

interface Branch {
  action: ExplainActionId;
  selection: string;
  conceptId?: string;
  text: string;
  status: "loading" | "done" | "error";
  meta?: string;
  error?: string;
}

/** Concepts mentioned in a passage (offline, by title/keyword). */
function mentionedConcepts(text: string): string[] {
  const t = text.toLowerCase();
  return CONCEPTS.filter((c) => [c.title, ...c.keywords].some((k) => k.length > 4 && t.includes(k.toLowerCase())))
    .slice(0, 5)
    .map((c) => c.id);
}

/**
 * Infinite depth: select any text inside an element marked data-explain to
 * branch into an explanation. Text inside a branch can itself be selected,
 * so learners can descend as far as they need and climb back by breadcrumb.
 */
export function SelectionMenu() {
  const { aiAvailable, openTutor, openPeek, focus } = useApp();
  const router = useRouter();
  const [menu, setMenu] = useState<{ x: number; y: number; text: string; conceptId?: string; context?: string; inBranch: boolean } | null>(null);
  const [trail, setTrail] = useState<Branch[]>([]);
  const [view, setView] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onUp = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-selection-menu]")) return;
      setTimeout(() => {
        const sel = window.getSelection();
        const text = sel?.toString().trim() ?? "";
        if (!sel || text.length < 2 || text.length > 2000 || !sel.rangeCount) return setMenu(null);
        const anchor = sel.anchorNode instanceof HTMLElement ? sel.anchorNode : sel.anchorNode?.parentElement;
        const host = anchor?.closest<HTMLElement>("[data-explain]");
        if (!host || anchor?.closest("input,textarea,[contenteditable]")) return setMenu(null);
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        setMenu({
          x: Math.min(Math.max(rect.left + rect.width / 2, 200), window.innerWidth - 200),
          y: rect.top,
          text,
          conceptId: host.dataset.concept || focus.conceptId || undefined,
          context: host.innerText.slice(0, 1200),
          inBranch: !!host.closest('[aria-label="Branch"]'),
        });
      }, 10);
    };
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-selection-menu]")) setMenu(null);
    };
    document.addEventListener("mouseup", onUp);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("mousedown", onDown);
    };
  }, [focus.conceptId]);

  const run = useCallback(
    async (action: ExplainActionId, selection: string, conceptId?: string, context?: string, append = true) => {
      setMenu(null);
      window.getSelection()?.removeAllRanges();
      if (action === "practice" && !aiAvailable && conceptId) {
        router.push(`/practice/${conceptId}`);
        return;
      }
      const branch: Branch = { action, selection, conceptId, text: "", status: "loading" };
      let index = 0;
      setTrail((t) => {
        const base = append ? t.slice(0, view + 1) : [];
        index = base.length;
        return [...base, branch];
      });
      setView(() => index);
      const update = (patch: Partial<Branch> | ((b: Branch) => Partial<Branch>)) =>
        setTrail((t) => t.map((b, i) => (i === index ? { ...b, ...(typeof patch === "function" ? patch(b) : patch) } : b)));
      if (!aiAvailable) {
        update({ status: "error", error: "offline" });
        return;
      }
      try {
        await stream("/api/explain", { action, selection, conceptId, context }, (e) => {
          if (e.type === "text") update((b) => ({ text: b.text + e.text }));
          else if (e.type === "done") update({ status: "done", meta: `${e.model}${e.fromCache ? " · cached" : ""} · ${formatCost(e.costUsd)}` });
          else if (e.type === "error") update({ status: "error", error: e.message });
        });
      } catch (e) {
        update({ status: "error", error: (e as Error).message });
      }
    },
    [aiAvailable, router, view],
  );

  const current = trail[view];
  const closePanel = () => {
    setTrail([]);
    setView(0);
  };

  return (
    <>
      {menu && (
        <div
          data-selection-menu
          className="fade-up fixed z-[60] flex max-w-[560px] -translate-x-1/2 -translate-y-full flex-wrap items-center border border-line-2 bg-bg-2 shadow-[0_12px_40px_rgba(0,0,0,.7)]"
          style={{ left: menu.x, top: menu.y - 8 }}
        >
          {EXPLAIN_ACTION_LIST.map((a) => (
            <button
              key={a.id}
              onClick={() => run(a.id, menu.text, menu.conceptId, menu.context, menu.inBranch)}
              className="mono px-2.5 py-2 text-[10px] tracking-[0.08em] text-fg-2 uppercase hover:bg-white/[.05] hover:text-fg"
            >
              {a.label}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-line-2" />
          <button
            onClick={() => {
              openTutor({ conceptId: menu.conceptId, selection: menu.text, documentId: focus.documentId ?? undefined });
              setMenu(null);
            }}
            className="mono px-2.5 py-2 text-[10px] tracking-[0.08em] text-accent uppercase hover:bg-white/[.05]"
          >
            Ask tutor
          </button>
          <button
            onClick={async () => {
              const t = menu.text;
              setMenu(null);
              const note = await addToNotes(t, menu.conceptId);
              setToast(`Added to “${note.title}”`);
              setTimeout(() => setToast(null), 2600);
            }}
            className="mono px-2.5 py-2 text-[10px] tracking-[0.08em] text-fg-2 uppercase hover:bg-white/[.05] hover:text-fg"
          >
            + Note
          </button>
        </div>
      )}
      {toast && (
        <div className="fade-up fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 border border-line-2 bg-bg-2 px-4 py-2 text-sm">
          {toast}
        </div>
      )}
      {current && (
        <div
          ref={panel}
          className="fade-up fixed right-5 bottom-5 z-[45] flex max-h-[72vh] w-[460px] max-w-[calc(100vw-2.5rem)] flex-col border border-line-2 bg-bg-1 shadow-[0_20px_80px_rgba(0,0,0,.85)]"
          role="dialog"
          aria-label="Branch"
        >
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <div className="mono flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-[10px] tracking-[0.08em] text-fg-3 uppercase">
              <span className="text-fg-4">Branch</span>
              {trail.map((b, i) => (
                <span key={i} className="flex shrink-0 items-center gap-1">
                  <span className="text-fg-4">›</span>
                  <button onClick={() => setView(i)} className={clsx(i === view ? "text-fg" : "hover:text-fg-2")} title={b.selection}>
                    {EXPLAIN_ACTION_LIST.find((a) => a.id === b.action)?.label}: {b.selection.slice(0, 18)}
                    {b.selection.length > 18 ? "…" : ""}
                  </button>
                </span>
              ))}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={closePanel} aria-label="Close branch">
              ✕
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4" data-explain data-concept={current.conceptId}>
            <blockquote className="mb-4 border-l border-accent/50 pl-3 text-sm text-fg-3">{current.selection.slice(0, 400)}</blockquote>
            {current.status === "error" && current.error === "offline" ? (
              <OfflineBranch branch={current} onPeek={openPeek} />
            ) : current.status === "error" ? (
              <p className="text-bad text-sm">{current.error}</p>
            ) : current.text ? (
              <BranchBody text={current.text} practice={current.action === "practice"} />
            ) : (
              <p className="label pulse-dot">Thinking</p>
            )}
            {current.meta && <p className="label mt-3 text-fg-4">{current.meta}</p>}
          </div>
          <div className="flex items-center gap-2 border-t border-line px-3 py-2">
            <p className="text-fg-4 flex-1 text-xs">Select text above to go deeper.</p>
            {current.text && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  const note = await addToNotes(current.text, current.conceptId, "AI explanation");
                  setToast(`Saved to “${note.title}”`);
                  setTimeout(() => setToast(null), 2600);
                }}
              >
                Save to notes
              </button>
            )}
            <button className="btn btn-sm" onClick={() => openTutor({ conceptId: current.conceptId, selection: current.selection })}>
              Continue in tutor
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function BranchBody({ text, practice }: { text: string; practice: boolean }) {
  const [reveal, setReveal] = useState(false);
  if (!practice) return <Markdown small>{text}</Markdown>;
  const [q, a] = text.split(/\n-{3,}\n/);
  return (
    <div>
      <Markdown small>{q}</Markdown>
      {a !== undefined &&
        (reveal ? (
          <div className="mt-4 border-t border-line pt-4">
            <Markdown small>{a}</Markdown>
          </div>
        ) : (
          <button className="btn btn-sm mt-4" onClick={() => setReveal(true)}>
            Show answer
          </button>
        ))}
    </div>
  );
}

function OfflineBranch({ branch, onPeek }: { branch: Branch; onPeek: (id: string) => void }) {
  const mentioned = mentionedConcepts(branch.selection);
  const c = branch.conceptId ? CONCEPT_BY_ID[branch.conceptId] : null;
  return (
    <div className="space-y-4 text-sm text-fg-2">
      <p>AI explanations need a connected provider. Here is what Continuum knows without one:</p>
      {branch.action === "prereqs" && c && (
        <div>
          <p className="label">{c.title} builds on</p>
          <ul className="mt-2 space-y-1">
            {c.prereqs.map((p) => (
              <li key={p}>
                <button className="link" onClick={() => onPeek(p)}>
                  {CONCEPT_BY_ID[p].title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {mentioned.length > 0 && (
        <div>
          <p className="label">Concepts in this passage</p>
          <ul className="mt-2 space-y-1">
            {mentioned.map((id) => (
              <li key={id}>
                <button className="link" onClick={() => onPeek(id)}>
                  {CONCEPT_BY_ID[id].title}
                </button>
                <span className="text-fg-3"> · {CONCEPT_BY_ID[id].summary.slice(0, 90)}…</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link href="/settings" className="btn btn-sm">
        Connect a provider
      </Link>
    </div>
  );
}
