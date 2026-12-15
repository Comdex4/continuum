"use client";

import { useEffect, useRef, useState } from "react";
import { Compartment, EditorState, StateEffect, StateField, type Extension } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  placeholder as cmPlaceholder,
  rectangularSelection,
  type DecorationSet,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, foldGutter, foldKeymap, indentOnInput, indentUnit } from "@codemirror/language";
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from "@codemirror/autocomplete";
import { highlightSelectionMatches, search, searchKeymap } from "@codemirror/search";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import clsx from "clsx";
import { LANGUAGES, type CodeLanguage } from "@/content/code/types";
import { completionsFor } from "@/lib/code/completions";
import { EDITOR_THEMES, editorTheme, type Chrome } from "@/lib/code/editor-themes";
import { useEditorPrefs, type EditorPrefs } from "@/lib/code/prefs";

/**
 * CodeMirror 6 with VS Code-style editing: autocomplete (Tab or Enter to
 * accept), multiple cursors (Alt+click, Ctrl/Cmd+D), find and replace
 * (Ctrl/Cmd+F), line moves (Alt+↑/↓), comment toggling (Ctrl/Cmd+/),
 * folding, and selectable colour themes. Ctrl/Cmd+Enter runs and
 * Ctrl/Cmd+Shift+Enter submits.
 *
 * With `filename`, the editor gets a tab bar (file name, settings) and a
 * status bar (cursor position, indentation, language).
 */

const setMarks = StateEffect.define<{ error: number | null; step: number | null }>();
const marks = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setMarks)) continue;
      const ranges = [];
      const doc = tr.state.doc;
      const { error, step } = e.value;
      if (step && step >= 1 && step <= doc.lines) ranges.push(Decoration.line({ class: "cm-step-line" }).range(doc.line(step).from));
      if (error && error >= 1 && error <= doc.lines && error !== step) ranges.push(Decoration.line({ class: "cm-error-line" }).range(doc.line(error).from));
      ranges.sort((a, b) => a.from - b.from);
      deco = Decoration.set(ranges);
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const fontTheme = (size: number) => EditorView.theme({ "&": { fontSize: `${size}px` } });
const completion = (on: boolean) => (on ? autocompletion({ activateOnTypingDelay: 60, icons: true }) : []);

export interface CodeEditorProps {
  value: string;
  onChange?: (v: string) => void;
  language: CodeLanguage;
  readOnly?: boolean;
  onRun?: () => void;
  onSubmit?: () => void;
  errorLine?: number | null;
  highlightLine?: number | null;
  minLines?: number;
  maxHeight?: number;
  placeholder?: string;
  label?: string;
  className?: string;
  /** Show a VS Code-style tab bar and status bar around the editor, with this file name. */
  filename?: string;
}

export function CodeEditor({ value, onChange, language, readOnly = false, onRun, onSubmit, errorLine = null, highlightLine = null, minLines = 3, maxHeight, placeholder, label, className, filename }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const [prefs, setPrefs] = useEditorPrefs();
  const [pos, setPos] = useState({ line: 1, col: 1, selected: 0 });
  const compartments = useRef({ theme: new Compartment(), font: new Compartment(), complete: new Compartment(), wrap: new Compartment() });
  const latest = useRef({ onChange, onRun, onSubmit, prefs, setPrefs });
  useEffect(() => {
    latest.current = { onChange, onRun, onSubmit, prefs, setPrefs };
  });
  const theme = editorTheme(prefs.theme);

  useEffect(() => {
    const c = compartments.current;
    const p = latest.current.prefs;
    const bumpFont = (d: number) => {
      latest.current.setPrefs({ fontSize: latest.current.prefs.fontSize + d });
      return true;
    };
    const exts: Extension[] = [
      lineNumbers(),
      foldGutter({ openText: "⌄", closedText: "›" }),
      highlightActiveLineGutter(),
      highlightSpecialChars(),
      history(),
      drawSelection(),
      dropCursor(),
      EditorState.allowMultipleSelections.of(true),
      indentOnInput(),
      bracketMatching(),
      closeBrackets(),
      rectangularSelection(),
      crosshairCursor(),
      highlightActiveLine(),
      highlightSelectionMatches(),
      search({ top: true }),
      indentUnit.of(language === "python" ? "    " : "  "),
      EditorState.tabSize.of(4),
      marks,
      language === "python" ? python() : javascript({ typescript: language === "typescript" }),
      completionsFor(language),
      c.theme.of(editorTheme(p.theme).extension),
      c.font.of(fontTheme(p.fontSize)),
      c.complete.of(completion(p.autocomplete)),
      c.wrap.of(p.wordWrap ? EditorView.lineWrapping : []),
      keymap.of([
        { key: "Mod-Enter", preventDefault: true, run: () => (latest.current.onRun?.(), true) },
        { key: "Mod-Shift-Enter", preventDefault: true, run: () => (latest.current.onSubmit?.(), true) },
        { key: "Mod-=", preventDefault: true, run: () => bumpFont(1) },
        { key: "Mod--", preventDefault: true, run: () => bumpFont(-1) },
        ...closeBracketsKeymap,
        ...completionKeymap,
        ...searchKeymap,
        ...foldKeymap,
        ...defaultKeymap,
        ...historyKeymap,
        indentWithTab,
      ]),
      EditorView.updateListener.of((u) => {
        if (u.docChanged) latest.current.onChange?.(u.state.doc.toString());
        if (u.docChanged || u.selectionSet) {
          const sel = u.state.selection.main;
          const line = u.state.doc.lineAt(sel.head);
          setPos({ line: line.number, col: sel.head - line.from + 1, selected: Math.abs(sel.to - sel.from) });
        }
      }),
      EditorView.contentAttributes.of({ "aria-label": label ?? "Code editor", spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
      EditorState.readOnly.of(readOnly),
      EditorView.editable.of(!readOnly),
    ];
    if (placeholder) exts.push(cmPlaceholder(placeholder));
    if (maxHeight) exts.push(EditorView.theme({ ".cm-scroller": { maxHeight: `${maxHeight}px`, overflow: "auto" } }));
    exts.push(EditorView.theme({ ".cm-content, .cm-gutter": { minHeight: `calc(${(minLines * 1.65).toFixed(2)}em + 20px)` } }));
    const v = new EditorView({ state: EditorState.create({ doc: value, extensions: exts }), parent: host.current! });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // The editor is rebuilt only when its configuration changes; `value` and preferences are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, readOnly, maxHeight, minLines, placeholder, label]);

  // Preferences change without rebuilding the editor (keeps undo history and cursor).
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const c = compartments.current;
    v.dispatch({
      effects: [
        c.theme.reconfigure(editorTheme(prefs.theme).extension),
        c.font.reconfigure(fontTheme(prefs.fontSize)),
        c.complete.reconfigure(completion(prefs.autocomplete)),
        c.wrap.reconfigure(prefs.wordWrap ? EditorView.lineWrapping : []),
      ],
    });
  }, [prefs]);

  // External value changes (reset, language switch, solution reveal).
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const cur = v.state.doc.toString();
    if (cur !== value) v.dispatch({ changes: { from: 0, to: cur.length, insert: value } });
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({ effects: setMarks.of({ error: errorLine, step: highlightLine }) });
  }, [errorLine, highlightLine, value, language, readOnly]);

  const editor = <div ref={host} className={filename ? undefined : className} data-testid="code-editor" data-language={language} data-theme={theme.id} />;
  if (!filename) return editor;

  const ch = theme.chrome;
  return (
    <div className={clsx("code-window", className)} style={{ backgroundColor: ch.tabActive }} data-testid="code-window">
      <div className="flex items-stretch text-[12px]" style={{ backgroundColor: ch.tabBar, borderBottom: `1px solid ${ch.border}` }}>
        <div className="flex items-center gap-2 px-3 py-1.5" style={{ backgroundColor: ch.tabActive, color: ch.fg, boxShadow: `inset 0 1px 0 ${ch.tabAccent}`, borderRight: `1px solid ${ch.border}` }}>
          <FileIcon language={language} />
          <span className="font-mono">{filename}</span>
          {readOnly && <span style={{ color: ch.muted }}>read-only</span>}
        </div>
        <span className="flex-1" />
        <EditorSettings prefs={prefs} setPrefs={setPrefs} chrome={ch} />
      </div>
      {editor}
      <div className="mono flex flex-wrap items-center gap-x-4 gap-y-0.5 px-3 py-[3px] text-[11px]" style={{ backgroundColor: ch.status, color: ch.statusFg }} data-testid="status-bar">
        <span>
          Ln {pos.line}, Col {pos.col}
          {pos.selected > 0 && ` (${pos.selected} selected)`}
        </span>
        <span className="flex-1" />
        <span className="hidden sm:inline">Spaces: {language === "python" ? 4 : 2}</span>
        <span className="hidden sm:inline">UTF-8</span>
        <span>{LANGUAGES[language].name}</span>
        <span className="hidden md:inline">{prefs.autocomplete ? "Suggestions on" : "Suggestions off"}</span>
      </div>
    </div>
  );
}

function FileIcon({ language }: { language: CodeLanguage }) {
  const spec = { python: { text: "py", bg: "#3572a5" }, javascript: { text: "js", bg: "#b39200" }, typescript: { text: "ts", bg: "#3178c6" } }[language];
  return (
    <span className="mono inline-flex h-[14px] min-w-[18px] items-center justify-center rounded-[2px] px-[3px] text-[9px] font-semibold text-white" style={{ backgroundColor: spec.bg }} aria-hidden>
      {spec.text}
    </span>
  );
}

const SHORTCUTS: [string, string][] = [
  ["Ctrl/⌘ Enter", "Run"],
  ["Ctrl/⌘ Shift Enter", "Submit"],
  ["Ctrl Space", "Show suggestions"],
  ["Enter", "Accept suggestion"],
  ["Ctrl/⌘ F", "Find and replace"],
  ["Ctrl/⌘ D", "Select next match"],
  ["Alt click", "Add a cursor"],
  ["Alt ↑ / ↓", "Move line"],
  ["Shift Alt ↓", "Copy line down"],
  ["Ctrl/⌘ /", "Toggle comment"],
  ["Ctrl/⌘ [ / ]", "Outdent / indent"],
  ["Ctrl/⌘ = / −", "Font size"],
];

function EditorSettings({ prefs, setPrefs, chrome }: { prefs: EditorPrefs; setPrefs: (p: Partial<EditorPrefs>) => void; chrome: Chrome }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        className="flex h-full items-center gap-1.5 px-3"
        style={{ color: chrome.muted }}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Editor settings"
        data-testid="editor-settings"
      >
        <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <path d="M9.1 1l.4 1.9c.4.1.8.3 1.1.5l1.7-1 1.3 1.3-1 1.7c.2.3.4.7.5 1.1L15 6.9v1.8l-1.9.4c-.1.4-.3.8-.5 1.1l1 1.7-1.3 1.3-1.7-1c-.3.2-.7.4-1.1.5L9.1 15H7.3l-.4-1.9c-.4-.1-.8-.3-1.1-.5l-1.7 1-1.3-1.3 1-1.7c-.2-.3-.4-.7-.5-1.1L1.4 9.1V7.3l1.9-.4c.1-.4.3-.8.5-1.1l-1-1.7 1.3-1.3 1.7 1c.3-.2.7-.4 1.1-.5L7.3 1h1.8zM8.2 5.5a2.7 2.7 0 100 5.4 2.7 2.7 0 000-5.4z" />
        </svg>
        <span className="hidden sm:inline">{editorTheme(prefs.theme).name}</span>
      </button>
      {open && (
        <div className="absolute top-full right-0 z-30 mt-1 w-[340px] max-w-[calc(100vw-2rem)] border border-line bg-bg-1 p-4 text-[12.5px] text-fg-2 shadow-2xl" role="dialog" aria-label="Editor settings">
          <p className="label">Theme</p>
          <div className="mt-2 grid grid-cols-2 gap-1" role="radiogroup" aria-label="Editor theme">
            {EDITOR_THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                role="radio"
                aria-checked={prefs.theme === th.id}
                onClick={() => setPrefs({ theme: th.id })}
                className={clsx("flex items-center gap-2 border px-2 py-1.5 text-left", prefs.theme === th.id ? "border-fg-3 text-fg" : "border-line hover:border-fg-4")}
                data-testid={`theme-${th.id}`}
              >
                <span className="inline-block h-3 w-3 shrink-0 border border-line" style={{ background: `linear-gradient(135deg, ${th.chrome.tabActive} 50%, ${th.chrome.tabAccent} 50%)` }} />
                <span className="truncate">{th.name}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="label">Font size</span>
            <span className="flex items-center gap-1">
              <button type="button" className="btn btn-sm" onClick={() => setPrefs({ fontSize: prefs.fontSize - 1 })} aria-label="Smaller font">
                −
              </button>
              <span className="mono w-10 text-center">{prefs.fontSize}</span>
              <button type="button" className="btn btn-sm" onClick={() => setPrefs({ fontSize: prefs.fontSize + 1 })} aria-label="Larger font">
                +
              </button>
            </span>
          </div>
          <label className="mt-3 flex cursor-pointer items-center justify-between">
            <span>Autocomplete suggestions</span>
            <input type="checkbox" checked={prefs.autocomplete} onChange={(e) => setPrefs({ autocomplete: e.target.checked })} data-testid="toggle-autocomplete" />
          </label>
          <label className="mt-2 flex cursor-pointer items-center justify-between">
            <span>Word wrap</span>
            <input type="checkbox" checked={prefs.wordWrap} onChange={(e) => setPrefs({ wordWrap: e.target.checked })} />
          </label>
          <details className="mt-4">
            <summary className="label cursor-pointer">Keyboard shortcuts</summary>
            <table className="mt-2 w-full text-[11.5px]">
              <tbody>
                {SHORTCUTS.map(([keys, what]) => (
                  <tr key={keys} className="border-t border-line">
                    <td className="mono py-1 text-fg-3">{keys}</td>
                    <td className="py-1 text-right">{what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <p className="mt-3 text-[11px] text-fg-4">Applies to every editor and is remembered on this device. Suggestions are by name: after a dot they list common methods, not only the ones that value has.</p>
        </div>
      )}
    </div>
  );
}

/** Read the current text of an editor inside `root` (used by tests and keyboard shortcuts). */
export function editorText(root: HTMLElement): string | null {
  const el = root.querySelector(".cm-editor");
  if (!el) return null;
  return EditorView.findFromDOM(el as HTMLElement)?.state.doc.toString() ?? null;
}
