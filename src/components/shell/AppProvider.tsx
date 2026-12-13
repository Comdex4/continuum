"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/client/api";
import { ConceptPeek } from "./ConceptPeek";
import { TutorPanel, type TutorOpenOptions } from "./TutorPanel";
import { SelectionMenu } from "./SelectionMenu";
import { CommandPalette } from "./CommandPalette";

interface ShellState {
  reviewDue: number;
  flashcardsDue: number;
  aiAvailable: boolean;
}

interface AppCtx extends ShellState {
  openPeek: (conceptId: string) => void;
  openTutor: (opts?: TutorOpenOptions) => void;
  openSearch: () => void;
  refresh: () => void;
  /** Pages declare what the learner is looking at, so the tutor has context. */
  setFocus: (f: { conceptId?: string | null; documentId?: number | null }) => void;
  focus: { conceptId?: string | null; documentId?: number | null };
}

const Ctx = createContext<AppCtx | null>(null);

export function useApp(): AppCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ShellState>({ reviewDue: 0, flashcardsDue: 0, aiAvailable: false });
  const [peekStack, setPeekStack] = useState<string[]>([]);
  const [tutor, setTutor] = useState<TutorOpenOptions | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [focus, setFocusState] = useState<{ conceptId?: string | null; documentId?: number | null }>({});
  const pathname = usePathname();

  const refresh = useCallback(() => {
    api<ShellState>("/api/state").then(setState).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    setPeekStack([]);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
      if (e.key === "Escape") {
        setPeekStack([]);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setFocus = useCallback((f: { conceptId?: string | null; documentId?: number | null }) => {
    setFocusState((old) => (old.conceptId === f.conceptId && old.documentId === f.documentId ? old : f));
  }, []);
  const openPeek = useCallback((id: string) => setPeekStack((s) => (s.at(-1) === id ? s : [...s, id])), []);
  const openTutor = useCallback((opts?: TutorOpenOptions) => setTutor({ ...opts, nonce: Date.now() }), []);
  const openSearch = useCallback(() => setSearchOpen(true), []);

  const value = useMemo<AppCtx>(
    () => ({
      ...state,
      openPeek,
      openTutor,
      openSearch,
      refresh,
      setFocus,
      focus,
    }),
    [state, refresh, focus, setFocus, openPeek, openTutor, openSearch],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <ConceptPeek stack={peekStack} onStack={setPeekStack} />
      <TutorPanel open={tutor} onClose={() => setTutor(null)} />
      <SelectionMenu />
      {searchOpen && <CommandPalette onClose={() => setSearchOpen(false)} />}
    </Ctx.Provider>
  );
}
