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
