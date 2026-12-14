"use client";

import { useEffect, useRef } from "react";
import { EditorState, StateEffect, StateField, type Extension } from "@codemirror/state";
import { Decoration, EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers, placeholder as cmPlaceholder, type DecorationSet } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { tags as t } from "@lezer/highlight";
import type { CodeLanguage } from "@/content/code/types";

/**
 * CodeMirror 6, themed to the instrument palette. Ctrl/Cmd+Enter runs,
 * Ctrl/Cmd+Shift+Enter submits. `errorLine` underlines the line an error
 * points at; `highlightLine` marks the current line of a step-through.
 */

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: "#9db6d4" },
  { tag: [t.string, t.special(t.string)], color: "#a3cbb0" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "#e8b47e" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#6d7076", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#f2f1ee" },
  { tag: [t.definition(t.variableName), t.definition(t.function(t.variableName)), t.className, t.definition(t.className)], color: "#f2f1ee", fontWeight: "500" },
  { tag: [t.variableName, t.propertyName], color: "#d9d8d4" },
  { tag: [t.operator, t.punctuation, t.bracket], color: "#a6a8ad" },
  { tag: [t.typeName, t.standard(t.variableName), t.self], color: "#c6b8e0" },
  { tag: t.invalid, color: "#dc8f80" },
]);

const theme = EditorView.theme(
  {
    "&": { backgroundColor: "#060708", color: "#f2f1ee", fontSize: "13.5px" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.65" },
    ".cm-content": { padding: "12px 0", caretColor: "#e8b47e" },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#e8b47e", borderLeftWidth: "2px" },
    ".cm-gutters": { backgroundColor: "#060708", color: "#45484d", border: "none", paddingLeft: "6px" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "#a6a8ad" },
    ".cm-activeLine": { backgroundColor: "rgb(255 255 255 / 0.025)" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "rgb(157 182 212 / 0.22) !important" },
    ".cm-matchingBracket": { backgroundColor: "rgb(255 255 255 / 0.08)", outline: "1px solid rgb(255 255 255 / 0.18)" },
    ".cm-line": { padding: "0 14px 0 6px" },
    ".cm-placeholder": { color: "#45484d" },
    ".cm-error-line": { backgroundColor: "rgb(220 143 128 / 0.10)", boxShadow: "inset 2px 0 0 #dc8f80" },
    ".cm-step-line": { backgroundColor: "rgb(232 180 126 / 0.12)", boxShadow: "inset 2px 0 0 #e8b47e" },
  },
  { dark: true },
);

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
}

export function CodeEditor({ value, onChange, language, readOnly = false, onRun, onSubmit, errorLine = null, highlightLine = null, minLines = 3, maxHeight, placeholder, label, className }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const cb = useRef({ onChange, onRun, onSubmit });
  useEffect(() => {
    cb.current = { onChange, onRun, onSubmit };
  });

  useEffect(() => {
    const exts: Extension[] = [
      lineNumbers(),
      highlightActiveLineGutter(),
      history(),
      indentOnInput(),
      bracketMatching(),
      closeBrackets(),
      highlightActiveLine(),
      indentUnit.of(language === "python" ? "    " : "  "),
      EditorState.tabSize.of(4),
      syntaxHighlighting(highlight),
      theme,
      marks,
      language === "python" ? python() : javascript({ typescript: language === "typescript" }),
      keymap.of([
        { key: "Mod-Enter", preventDefault: true, run: () => (cb.current.onRun?.(), true) },
        { key: "Mod-Shift-Enter", preventDefault: true, run: () => (cb.current.onSubmit?.(), true) },
        ...closeBracketsKeymap,
        ...defaultKeymap,
        ...historyKeymap,
        indentWithTab,
      ]),
      EditorView.updateListener.of((u) => {
        if (u.docChanged) cb.current.onChange?.(u.state.doc.toString());
      }),
      EditorView.contentAttributes.of({ "aria-label": label ?? "Code editor", spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
      EditorState.readOnly.of(readOnly),
      EditorView.editable.of(!readOnly),
    ];
    if (placeholder) exts.push(cmPlaceholder(placeholder));
    if (maxHeight) exts.push(EditorView.theme({ ".cm-scroller": { maxHeight: `${maxHeight}px`, overflow: "auto" } }));
    exts.push(EditorView.theme({ ".cm-content, .cm-gutter": { minHeight: `${minLines * 1.65 * 13.5 + 24}px` } }));
    const v = new EditorView({ state: EditorState.create({ doc: value, extensions: exts }), parent: host.current! });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // The editor is rebuilt only when its configuration changes; `value` is synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, readOnly, maxHeight, minLines, placeholder, label]);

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

  return <div ref={host} className={className} data-testid="code-editor" data-language={language} />;
}

/** Read the current text of an editor inside `root` (used by tests and keyboard shortcuts). */
export function editorText(root: HTMLElement): string | null {
  const el = root.querySelector(".cm-editor");
  if (!el) return null;
  return EditorView.findFromDOM(el as HTMLElement)?.state.doc.toString() ?? null;
}
