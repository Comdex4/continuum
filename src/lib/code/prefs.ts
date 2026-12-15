"use client";

import { useSyncExternalStore } from "react";
import type { CodeLanguage } from "@/content/code/types";

/** Small localStorage helpers: preferred language and per-exercise drafts. */

const LANG_KEY = "continuum.code.lang";
const listeners = new Set<() => void>();

export function getPreferredLanguage(): CodeLanguage {
  if (typeof window === "undefined") return "python";
  const v = window.localStorage.getItem(LANG_KEY);
  return v === "javascript" || v === "typescript" || v === "python" ? v : "python";
}

export function setPreferredLanguage(l: CodeLanguage) {
  try {
    window.localStorage.setItem(LANG_KEY, l);
  } catch {}
  listeners.forEach((f) => f());
}

/** The learner's preferred language (Python until they choose otherwise). */
export function usePreferredLanguage(): [CodeLanguage, (l: CodeLanguage) => void] {
  const lang = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => void listeners.delete(cb);
    },
    getPreferredLanguage,
    () => "python" as CodeLanguage,
  );
  return [lang, setPreferredLanguage];
}

const draftKey = (id: string, lang: CodeLanguage) => `continuum.code.draft.${id}.${lang}`;

export function loadDraft(id: string, lang: CodeLanguage): string | null {
  try {
    return window.localStorage.getItem(draftKey(id, lang));
  } catch {
    return null;
  }
}

export function saveDraft(id: string, lang: CodeLanguage, code: string | null) {
  try {
    if (code === null) window.localStorage.removeItem(draftKey(id, lang));
    else window.localStorage.setItem(draftKey(id, lang), code);
  } catch {}
}

// ---------------------------------------------------------------------------
// Editor preferences: theme, font size, autocomplete, word wrap.
// ---------------------------------------------------------------------------

export interface EditorPrefs {
  theme: string;
  fontSize: number;
  autocomplete: boolean;
  wordWrap: boolean;
}

export const DEFAULT_EDITOR_PREFS: EditorPrefs = { theme: "continuum", fontSize: 13.5, autocomplete: true, wordWrap: false };
const EDITOR_KEY = "continuum.code.editor";
const editorListeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedPrefs: EditorPrefs = DEFAULT_EDITOR_PREFS;

export function getEditorPrefs(): EditorPrefs {
  if (typeof window === "undefined") return DEFAULT_EDITOR_PREFS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(EDITOR_KEY);
  } catch {}
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedPrefs = { ...DEFAULT_EDITOR_PREFS, ...(raw ? (JSON.parse(raw) as Partial<EditorPrefs>) : {}) };
    } catch {
      cachedPrefs = DEFAULT_EDITOR_PREFS;
    }
  }
  return cachedPrefs;
}

export function setEditorPrefs(patch: Partial<EditorPrefs>) {
  const next = { ...getEditorPrefs(), ...patch };
  next.fontSize = Math.min(22, Math.max(11, next.fontSize));
  try {
    window.localStorage.setItem(EDITOR_KEY, JSON.stringify(next));
  } catch {}
  editorListeners.forEach((fn) => fn());
}

/** Editor preferences shared by every editor on the page, remembered across visits. */
export function useEditorPrefs(): [EditorPrefs, (p: Partial<EditorPrefs>) => void] {
  const prefs = useSyncExternalStore(
    (cb) => {
      editorListeners.add(cb);
      const onStorage = (e: StorageEvent) => e.key === EDITOR_KEY && cb();
      window.addEventListener("storage", onStorage);
      return () => {
        editorListeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    getEditorPrefs,
    () => DEFAULT_EDITOR_PREFS,
  );
  return [prefs, setEditorPrefs];
}
