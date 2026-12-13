"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { MASTERY_LABELS, MASTERY_ORDER, type MasteryState } from "@/lib/learning/mastery";
import { MasteryGlyph } from "@/components/MasteryGlyph";
import { useApp } from "@/components/shell/AppProvider";
import type { UniverseData, UniverseConcept } from "./types";
import type { UniverseEngine } from "./engine";

export type { UniverseData } from "./types";

export function UniverseClient({ data }: { data: UniverseData }) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const engine = useRef<UniverseEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [noGl, setNoGl] = useState(false);
  const [selected, setSelected] = useState<string | null>(data.focus);
  const [hovered, setHovered] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const { setFocus } = useApp();

  const byId = useMemo(() => Object.fromEntries(data.concepts.map((c) => [c.id, c])), [data.concepts]);
  const courseById = useMemo(() => Object.fromEntries(data.courses.map((c) => [c.id, c])), [data.courses]);
  const subjectName = useMemo(() => Object.fromEntries(data.subjects.map((s) => [s.id, s.name])), [data.subjects]);
  const dependents = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const c of data.concepts) for (const p of c.prereqs) (out[p] ??= []).push(c.id);
    return out;
  }, [data.concepts]);

  // Boot the renderer (three.js is loaded only on the client).
  useEffect(() => {
    let cancelled = false;
    let instance: UniverseEngine | null = null;
    import("./engine").then(({ UniverseEngine, webglAvailable }) => {
      if (cancelled || !host.current || !labels.current) return;
      if (!webglAvailable()) {
        setNoGl(true);
        return;
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      instance = new UniverseEngine(host.current, labels.current, data, { onHover: setHovered, onSelect: setSelected }, { reducedMotion: reduced });
      engine.current = instance;
      setReady(true);
      if (data.focus && data.layout.concepts[data.focus]) instance.select(data.focus);
    });
    return () => {
      cancelled = true;
      instance?.dispose();
      engine.current = null;
    };
    // The engine is built once per data snapshot.
  }, [data]);

  useEffect(() => {
    setFocus({ conceptId: selected });
  }, [selected, setFocus]);

  useEffect(() => {
    engine.current?.setInset(selected ? 400 : 0);
  }, [selected, ready]);

  // Search and subject filter highlight a subset of stars.
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && !subject) return null;
    return data.concepts.filter((c) => {
      if (subject && courseById[c.course]?.subject !== subject) return false;
      if (!q) return true;
      return c.title.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q) || courseById[c.course]?.name.toLowerCase().includes(q);
    });
  }, [query, subject, data.concepts, courseById]);

  useEffect(() => {
    engine.current?.setHighlight(matches ? new Set(matches.map((m) => m.id)) : null);
  }, [matches, ready]);

  const choose = useCallback((id: string | null) => {
    setSelected(id);
    engine.current?.select(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
      if (e.key === "Escape") {
        if (typing) (t as HTMLInputElement).blur();
        else if (selected) choose(null);
      } else if (!typing && e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (!typing && (e.key === "r" || e.key === "R")) {
        engine.current?.resetView();
      } else if (!typing && (e.key === "=" || e.key === "+")) engine.current?.zoom(0.7);
      else if (!typing && (e.key === "-" || e.key === "_")) engine.current?.zoom(1.4);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, choose]);

  const counts = useMemo(() => {
    const c: Record<MasteryState, number> = { unseen: 0, introduced: 0, developing: 0, familiar: 0, proficient: 0, mastered: 0 };
    let due = 0;
    for (const x of data.concepts) {
      c[x.state]++;
      if (x.due) due++;
    }
    return { ...c, due };
  }, [data.concepts]);
  const lit = data.concepts.length - counts.unseen;

  const sel = selected ? byId[selected] : null;
  const hov = hovered && hovered !== selected ? byId[hovered] : null;

  return (
    <div className="relative h-[calc(100dvh-3rem)] w-full overflow-hidden bg-black select-none" data-testid="universe">
      <div ref={host} className="absolute inset-0" />
      <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden />

      {noGl && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="ticks max-w-sm border border-line bg-bg-1 p-6 text-center">
            <p className="label">WebGL unavailable</p>
            <p className="mt-3 text-sm text-fg-2">This browser can’t render the 3D universe. The same map is available as a list.</p>
            <Link href="/concepts" className="btn mt-5">
              Open list view
            </Link>
          </div>
        </div>
      )}

      {/* Top-left: title, search, filters */}
      <div className="pointer-events-none absolute top-0 left-0 flex w-[340px] max-w-[calc(100vw-2rem)] flex-col gap-4 p-5">
        <div className="pointer-events-auto">
          <p className="label">Knowledge universe</p>
          <h1 className="display mt-2 text-4xl leading-none">
            {data.concepts.length} concepts, <span className="text-fg-3 italic">{lit} lit</span>
          </h1>
        </div>
        <div className="pointer-events-auto relative">
          <input
            ref={searchRef}
            className="field w-full pr-10"
            placeholder="Find a concept…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches?.[0]) {
                choose(matches[0].id);
                (e.target as HTMLInputElement).blur();
              }
            }}
            aria-label="Search concepts"
          />
          <span className="kbd absolute top-1/2 right-2.5 -translate-y-1/2">/</span>
          {query.trim() && matches && (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-auto border border-line-2 bg-bg-1/95 backdrop-blur">
              {matches.length === 0 && <li className="px-3 py-2.5 text-sm text-fg-3">No concept matches “{query}”.</li>}
              {matches.slice(0, 12).map((m) => (
                <li key={m.id}>
                  <button
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-white/[0.04]"
                    onClick={() => {
                      choose(m.id);
                      setQuery("");
                    }}
                  >
                    <MasteryGlyph state={m.state} due={m.due} />
                    <span className="min-w-0 flex-1 truncate">{m.title}</span>
                    <span className="mono text-[10px] text-fg-4">{courseById[m.course]?.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="pointer-events-auto flex flex-wrap gap-1.5">
          {data.subjects.map((s) => (
            <button key={s.id} className={clsx("chip", subject === s.id && "chip-on")} onClick={() => setSubject(subject === s.id ? null : s.id)}>
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Top-right: view controls */}
      <div className={clsx("absolute top-5 flex items-center gap-1.5 transition-[right] duration-300", sel ? "right-[420px] max-sm:hidden" : "right-5")}>
        <div className="flex border border-line-2">
          <span className="mono bg-white/[0.06] px-3 py-1.5 text-[10.5px] tracking-[0.14em] text-fg uppercase">Universe</span>
          <Link href="/concepts" className="mono px-3 py-1.5 text-[10.5px] tracking-[0.14em] text-fg-3 uppercase hover:text-fg-2">
            List
          </Link>
        </div>
        <button className="btn btn-sm btn-ghost" onClick={() => engine.current?.zoom(0.7)} aria-label="Zoom in">
          +
        </button>
        <button className="btn btn-sm btn-ghost" onClick={() => engine.current?.zoom(1.4)} aria-label="Zoom out">
          −
        </button>
        <button className="btn btn-sm btn-ghost" onClick={() => engine.current?.resetView()} title="Reset view (R)">
          Reset
        </button>
      </div>

      {/* Bottom-left: path + legend */}
      <div className="pointer-events-none absolute bottom-0 left-0 flex flex-col gap-4 p-5">
        {data.path ? (
          <div className="pointer-events-auto w-[320px] border border-line bg-black/60 p-4 backdrop-blur">
            <p className="label flex items-center gap-2">
              <span className="inline-block h-px w-4 bg-accent" /> Active path
            </p>
            <p className="mt-2 line-clamp-2 text-sm text-fg">{data.path.goal}</p>
            <div className="mt-3 h-px bg-line-2">
              <div className="h-px bg-fg" style={{ width: `${data.path.progress * 100}%` }} />
            </div>
            <p className="mono mt-3 text-[11px] text-fg-3">
              {Math.round(data.path.progress * 100)}% · {data.path.order.length} stars
            </p>
            {data.path.next[0] && (
              <button className="mt-2 flex w-full items-baseline gap-2 text-left text-[12.5px] text-fg-2 hover:text-fg" onClick={() => choose(data.path!.next[0])}>
                <span className="label text-accent">Next</span>
                <span className="link truncate">{byId[data.path.next[0]]?.title}</span>
                <span aria-hidden>→</span>
              </button>
            )}
          </div>
        ) : (
          <div className="pointer-events-auto w-[320px] border border-line bg-black/60 p-4 backdrop-blur">
            <p className="label">No active path</p>
            <p className="mt-2 text-sm text-fg-2">Tell Continuum what you want to learn and a route through the stars appears here.</p>
            <Link href="/paths" className="link mt-3 inline-block text-[12px]">
              Plan a path →
            </Link>
          </div>
        )}
        <Legend counts={counts} />
      </div>

      {/* Hover card */}
      {hov && !sel && (
        <div className="pointer-events-none absolute right-5 bottom-5 w-[300px] border border-line bg-black/70 p-4 backdrop-blur">
          <p className="label">{courseById[hov.course]?.name}</p>
          <p className="mt-1.5 text-[15px] text-fg">{hov.title}</p>
          <p className="mt-1.5 line-clamp-3 text-[12.5px] leading-relaxed text-fg-3">{hov.summary}</p>
        </div>
      )}

      {/* Selection panel */}
      {sel && (
        <ConceptPanel
          c={sel}
          courseName={courseById[sel.course]?.name ?? ""}
          subjectName={subjectName[courseById[sel.course]?.subject ?? ""] ?? ""}
          byId={byId}
          dependents={dependents[sel.id] ?? []}
          onPick={choose}
          onClose={() => choose(null)}
          onPath={!!data.path?.order.includes(sel.id)}
        />
      )}

      {ready && (
        <p className="mono pointer-events-none absolute right-5 bottom-3 hidden text-[10px] tracking-[0.12em] text-fg-4 uppercase lg:block" style={{ display: sel || hov ? "none" : undefined }}>
          Drag to orbit · right-drag to pan · scroll to zoom · click a star
        </p>
      )}
    </div>
  );
}

function Legend({ counts }: { counts: Record<MasteryState | "due", number> }) {
  return (
    <div className="pointer-events-auto w-[320px] border border-line bg-black/60 p-4 backdrop-blur">
      <p className="label">Legend</p>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
        {[...MASTERY_ORDER].reverse().map((s, i) => (
          <li key={s} className="flex items-center gap-2 text-[12px] text-fg-2">
            <span
              className="inline-block rounded-full bg-white"
              style={{ width: 3 + (5 - i) * 0.9, height: 3 + (5 - i) * 0.9, opacity: [1, 0.92, 0.78, 0.6, 0.46, 0.3][i], boxShadow: `0 0 ${8 - i}px rgba(255,255,255,${0.6 - i * 0.1})` }}
            />
            <span className="flex-1">{s === "unseen" ? "Unseen" : MASTERY_LABELS[s]}</span>
            <span className="mono text-[11px] text-fg-4 tabular-nums">{counts[s]}</span>
          </li>
        ))}
        <li className="flex items-center gap-2 text-[12px] text-fg-2">
          <span className="inline-block h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_#e8b47e]" />
          <span className="flex-1">Review due</span>
          <span className="mono text-[11px] text-fg-4 tabular-nums">{counts.due}</span>
        </li>
        <li className="flex items-center gap-2 text-[12px] text-fg-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-fg-3" />
          <span className="flex-1">On your path</span>
        </li>
      </ul>
      <p className="mt-3 text-[11.5px] leading-relaxed text-fg-4">Brightness is mastery; stars dim as predicted recall fades. Foundations sit near the core.</p>
    </div>
  );
}

function ConceptPanel({
  c,
  courseName,
  subjectName,
  byId,
  dependents,
  onPick,
  onClose,
  onPath,
}: {
  c: UniverseConcept;
  courseName: string;
  subjectName: string;
  byId: Record<string, UniverseConcept>;
  dependents: string[];
  onPick: (id: string) => void;
  onClose: () => void;
  onPath: boolean;
}) {
  const { openTutor, openPeek } = useApp();
  const started = c.state !== "unseen";
  const missing = c.prereqs.filter((p) => {
    const s = byId[p];
    return s && !s.testedOut && !["familiar", "proficient", "mastered"].includes(s.state);
  });
  return (
    <aside className="slide-in-right absolute top-0 right-0 bottom-0 flex w-[400px] max-w-full flex-col border-l border-line bg-bg/90 backdrop-blur-md" aria-label={c.title}>
      <div className="flex items-start gap-3 border-b border-line px-6 pt-16 pb-5">
        <div className="min-w-0 flex-1">
          <p className="label">
            {subjectName} / {courseName}
          </p>
          <h2 className="display mt-3 text-[34px] leading-[1.05]">{c.title}</h2>
        </div>
        <button className="btn btn-ghost btn-sm -mr-2" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <p className="text-[14px] leading-relaxed text-fg-2">{c.summary}</p>
        <dl className="mt-6 grid grid-cols-2 border-t border-l border-line">
          <div className="border-r border-b border-line px-3 py-2.5">
            <dt className="label">State</dt>
            <dd className="mt-1.5 flex items-center gap-2 text-[13px]">
              <MasteryGlyph state={c.state} due={c.due} />
              {c.testedOut && c.state === "unseen" ? "Tested out" : MASTERY_LABELS[c.state]}
            </dd>
          </div>
          <div className="border-r border-b border-line px-3 py-2.5">
            <dt className="label">Recall</dt>
            <dd className={clsx("mono mt-1.5 text-[13px]", c.due && "text-accent")}>
              {c.retrievability == null ? "—" : `${Math.round(c.retrievability * 100)}%`}
              {c.due && " · due"}
            </dd>
          </div>
          <div className="border-r border-b border-line px-3 py-2.5">
            <dt className="label">Level</dt>
            <dd className="mono mt-1.5 text-[13px]">{["", "Secondary", "Year 1", "Year 2", "Upper UG", "Graduate"][c.level]}</dd>
          </div>
          <div className="border-r border-b border-line px-3 py-2.5">
            <dt className="label">Estimate</dt>
            <dd className="mono mt-1.5 text-[13px]">~{c.minutes} min</dd>
          </div>
        </dl>
        {onPath && <p className="mono mt-3 text-[11px] text-accent">◦ On your active path</p>}

        {missing.length > 0 && (
          <p className="mt-5 border-l border-accent/60 pl-3 text-[12.5px] leading-relaxed text-fg-2">
            {missing.length} prerequisite{missing.length > 1 ? "s" : ""} not yet familiar. You can still start; the lesson will link back when they come up.
          </p>
        )}

        <Section title={`Built on · ${c.prereqs.length}`}>
          {c.prereqs.length === 0 && <p className="text-[12.5px] text-fg-4">A foundation: no prerequisites.</p>}
          {c.prereqs.map((p) => byId[p] && <Row key={p} c={byId[p]} onPick={onPick} />)}
        </Section>
        <Section title={`Unlocks · ${dependents.length}`}>
          {dependents.length === 0 && <p className="text-[12.5px] text-fg-4">At the frontier of this map.</p>}
          {dependents.map((d) => byId[d] && <Row key={d} c={byId[d]} onPick={onPick} />)}
        </Section>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-line p-4">
        <Link href={`/learn/${c.id}`} className="btn btn-primary col-span-2 justify-center">
          {c.due ? "Review lesson" : started ? "Continue lesson" : c.authored ? "Begin lesson" : "Open lesson"}
          {!c.authored && <span className="mono text-[9.5px] opacity-60">AI</span>}
        </Link>
        <Link href={`/practice/${c.id}`} className="btn justify-center">
          Practice
        </Link>
        <button className="btn justify-center" onClick={() => openTutor({ conceptId: c.id })}>
          Ask tutor
        </button>
        <button className="btn btn-ghost col-span-2 justify-center" onClick={() => openPeek(c.id)}>
          Quick look
        </button>
      </div>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <p className="label">{title}</p>
      <ul className="mt-2.5 border-t border-line">{children}</ul>
    </section>
  );
}

function Row({ c, onPick }: { c: UniverseConcept; onPick: (id: string) => void }) {
  return (
    <li className="border-b border-line">
      <button className="flex w-full items-center gap-2.5 py-2 text-left text-[13px] text-fg-2 hover:text-fg" onClick={() => onPick(c.id)}>
        <MasteryGlyph state={c.state} due={c.due} />
        <span className="flex-1">{c.title}</span>
        <span className="text-fg-4">→</span>
      </button>
    </li>
  );
}
