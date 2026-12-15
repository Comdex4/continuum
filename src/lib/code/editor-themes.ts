import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

/**
 * Editor colour themes: the Continuum instrument palette plus a few familiar
 * editor themes. Each theme styles the editor, its syntax, the autocomplete
 * and search popups, and the VS Code-style tab bar and status bar around it.
 */

interface Syntax {
  keyword: string;
  control?: string;
  string: string;
  number: string;
  comment: string;
  fn: string;
  def: string;
  variable: string;
  property?: string;
  operator: string;
  type: string;
  builtin?: string;
  invalid: string;
  typeItalic?: boolean;
}

export interface Chrome {
  /** Tab strip background and the active tab. */
  tabBar: string;
  tabActive: string;
  tabAccent: string;
  fg: string;
  muted: string;
  /** Status bar background and text. */
  status: string;
  statusFg: string;
  border: string;
}

export interface EditorTheme {
  id: string;
  name: string;
  dark: boolean;
  chrome: Chrome;
  extension: Extension;
}

interface Spec {
  id: string;
  name: string;
  dark: boolean;
  bg: string;
  fg: string;
  gutterFg: string;
  gutterActive: string;
  activeLine: string;
  selection: string;
  cursor: string;
  panel: string;
  panelSelected: string;
  panelSelectedFg: string;
  syntax: Syntax;
  chrome: Chrome;
}

function build(s: Spec): EditorTheme {
  const x = s.syntax;
  const highlight = HighlightStyle.define([
    { tag: [t.keyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword, t.modifier], color: x.keyword },
    { tag: [t.controlKeyword], color: x.control ?? x.keyword },
    { tag: [t.string, t.special(t.string), t.regexp], color: x.string },
    { tag: [t.number, t.bool, t.null, t.atom], color: x.number },
    { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], color: x.comment, fontStyle: "italic" },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: x.fn },
    { tag: [t.definition(t.function(t.variableName)), t.definition(t.variableName)], color: x.def },
    { tag: [t.className, t.definition(t.className), t.typeName, t.namespace], color: x.type, fontStyle: x.typeItalic ? "italic" : undefined },
    { tag: [t.variableName], color: x.variable },
    { tag: [t.propertyName, t.attributeName], color: x.property ?? x.variable },
    { tag: [t.standard(t.variableName), t.self, t.special(t.variableName)], color: x.builtin ?? x.type },
    { tag: [t.operator, t.punctuation, t.bracket, t.separator], color: x.operator },
    { tag: t.invalid, color: x.invalid },
  ]);
  const theme = EditorView.theme(
    {
      "&": { backgroundColor: s.bg, color: s.fg },
      "&.cm-focused": { outline: "none" },
      ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.65" },
      ".cm-content": { padding: "10px 0", caretColor: s.cursor },
      ".cm-cursor, .cm-dropCursor": { borderLeftColor: s.cursor, borderLeftWidth: "2px" },
      ".cm-gutters": { backgroundColor: s.bg, color: s.gutterFg, border: "none", paddingLeft: "4px" },
      ".cm-activeLineGutter": { backgroundColor: "transparent", color: s.gutterActive },
      ".cm-activeLine": { backgroundColor: s.activeLine },
      "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: `${s.selection} !important` },
      ".cm-selectionMatch": { backgroundColor: s.dark ? "rgb(255 255 255 / 0.09)" : "rgb(0 0 0 / 0.07)" },
      ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": { backgroundColor: s.dark ? "rgb(255 255 255 / 0.10)" : "rgb(0 0 0 / 0.08)", outline: `1px solid ${s.gutterFg}` },
      ".cm-line": { padding: "0 14px 0 6px" },
      ".cm-placeholder": { color: s.gutterFg },
      ".cm-foldGutter .cm-gutterElement": { color: s.gutterFg, cursor: "pointer", padding: "0 4px" },
      ".cm-foldPlaceholder": { backgroundColor: s.panel, border: `1px solid ${s.chrome.border}`, color: s.fg, padding: "0 6px" },
      ".cm-error-line": { backgroundColor: "rgb(220 90 80 / 0.12)", boxShadow: "inset 2px 0 0 #e05d50" },
      ".cm-step-line": { backgroundColor: "rgb(232 180 126 / 0.16)", boxShadow: "inset 2px 0 0 #e8b47e" },
      ".cm-tooltip": { backgroundColor: s.panel, color: s.fg, border: `1px solid ${s.chrome.border}`, borderRadius: "3px", boxShadow: "0 6px 24px rgb(0 0 0 / 0.35)" },
      ".cm-tooltip-autocomplete > ul": { fontFamily: "var(--font-mono)", fontSize: "0.92em", maxHeight: "16em" },
      ".cm-tooltip-autocomplete > ul > li": { padding: "2px 8px 2px 4px", lineHeight: "1.55" },
      ".cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: s.panelSelected, color: s.panelSelectedFg },
      ".cm-completionDetail": { color: s.gutterFg, fontStyle: "normal", marginLeft: "0.8em" },
      ".cm-completionMatchedText": { textDecoration: "none", color: s.dark ? "#4fc1ff" : "#0066bf", fontWeight: "600" },
      ".cm-completionInfo": { backgroundColor: s.panel, color: s.fg, border: `1px solid ${s.chrome.border}`, padding: "6px 10px", maxWidth: "28em", whiteSpace: "pre-wrap", fontSize: "12px" },
      ".cm-completionIcon": { opacity: "0.8", width: "1.2em", paddingRight: "0.4em" },
      ".cm-panels": { backgroundColor: s.panel, color: s.fg, borderColor: s.chrome.border },
      ".cm-panels-top": { borderBottom: `1px solid ${s.chrome.border}` },
      ".cm-panels-bottom": { borderTop: `1px solid ${s.chrome.border}` },
      ".cm-search": { fontFamily: "var(--font-sans)", fontSize: "12px" },
      ".cm-search input, .cm-search button": { fontSize: "12px" },
      ".cm-textfield": { backgroundColor: s.bg, color: s.fg, border: `1px solid ${s.chrome.border}` },
      ".cm-button": { backgroundImage: "none", backgroundColor: s.chrome.tabBar, color: s.fg, border: `1px solid ${s.chrome.border}` },
      ".cm-searchMatch": { backgroundColor: s.dark ? "rgb(234 92 0 / 0.33)" : "rgb(234 92 0 / 0.25)" },
      ".cm-searchMatch-selected": { backgroundColor: s.dark ? "rgb(81 92 106 / 0.9)" : "rgb(166 200 255 / 0.9)" },
      ".cm-lintRange-error": { backgroundImage: "none", textDecoration: "underline wavy #e05d50", textUnderlineOffset: "3px" },
      ".cm-diagnostic-error": { borderLeft: "3px solid #e05d50" },
    },
    { dark: s.dark },
  );
  return { id: s.id, name: s.name, dark: s.dark, chrome: s.chrome, extension: [theme, syntaxHighlighting(highlight)] };
}

export const EDITOR_THEMES: EditorTheme[] = [
  build({
    id: "continuum",
    name: "Continuum",
    dark: true,
    bg: "#060708",
    fg: "#f2f1ee",
    gutterFg: "#45484d",
    gutterActive: "#a6a8ad",
    activeLine: "rgb(255 255 255 / 0.025)",
    selection: "rgb(157 182 212 / 0.22)",
    cursor: "#e8b47e",
    panel: "#101113",
    panelSelected: "#24272c",
    panelSelectedFg: "#f2f1ee",
    syntax: { keyword: "#9db6d4", string: "#a3cbb0", number: "#e8b47e", comment: "#6d7076", fn: "#f2f1ee", def: "#f2f1ee", variable: "#d9d8d4", operator: "#a6a8ad", type: "#c6b8e0", invalid: "#dc8f80" },
    chrome: { tabBar: "#0b0c0e", tabActive: "#060708", tabAccent: "#e8b47e", fg: "#d9d8d4", muted: "#6d7076", status: "#0b0c0e", statusFg: "#a6a8ad", border: "#1d1f23" },
  }),
  build({
    id: "dark-plus",
    name: "Dark+ (VS Code)",
    dark: true,
    bg: "#1e1e1e",
    fg: "#d4d4d4",
    gutterFg: "#858585",
    gutterActive: "#c6c6c6",
    activeLine: "rgb(255 255 255 / 0.04)",
    selection: "#264f78",
    cursor: "#aeafad",
    panel: "#252526",
    panelSelected: "#04395e",
    panelSelectedFg: "#ffffff",
    syntax: { keyword: "#569cd6", control: "#c586c0", string: "#ce9178", number: "#b5cea8", comment: "#6a9955", fn: "#dcdcaa", def: "#dcdcaa", variable: "#9cdcfe", operator: "#d4d4d4", type: "#4ec9b0", builtin: "#4ec9b0", invalid: "#f44747" },
    chrome: { tabBar: "#252526", tabActive: "#1e1e1e", tabAccent: "#007acc", fg: "#ffffff", muted: "#969696", status: "#007acc", statusFg: "#ffffff", border: "#3c3c3c" },
  }),
  build({
    id: "light-plus",
    name: "Light+ (VS Code)",
    dark: false,
    bg: "#ffffff",
    fg: "#1f1f1f",
    gutterFg: "#6e7681",
    gutterActive: "#0b216f",
    activeLine: "rgb(0 0 0 / 0.035)",
    selection: "#add6ff",
    cursor: "#000000",
    panel: "#f8f8f8",
    panelSelected: "#0060c0",
    panelSelectedFg: "#ffffff",
    syntax: { keyword: "#0000ff", control: "#af00db", string: "#a31515", number: "#098658", comment: "#008000", fn: "#795e26", def: "#795e26", variable: "#001080", operator: "#000000", type: "#267f99", builtin: "#267f99", invalid: "#cd3131" },
    chrome: { tabBar: "#f3f3f3", tabActive: "#ffffff", tabAccent: "#005fb8", fg: "#333333", muted: "#717171", status: "#007acc", statusFg: "#ffffff", border: "#e5e5e5" },
  }),
  build({
    id: "github-dark",
    name: "GitHub Dark",
    dark: true,
    bg: "#0d1117",
    fg: "#e6edf3",
    gutterFg: "#6e7681",
    gutterActive: "#e6edf3",
    activeLine: "rgb(110 118 129 / 0.10)",
    selection: "rgb(56 139 253 / 0.30)",
    cursor: "#2f81f7",
    panel: "#161b22",
    panelSelected: "#1f6feb",
    panelSelectedFg: "#ffffff",
    syntax: { keyword: "#ff7b72", string: "#a5d6ff", number: "#79c0ff", comment: "#8b949e", fn: "#d2a8ff", def: "#d2a8ff", variable: "#e6edf3", property: "#79c0ff", operator: "#ff7b72", type: "#ffa657", builtin: "#79c0ff", invalid: "#f85149" },
    chrome: { tabBar: "#010409", tabActive: "#0d1117", tabAccent: "#f78166", fg: "#e6edf3", muted: "#7d8590", status: "#010409", statusFg: "#7d8590", border: "#30363d" },
  }),
  build({
    id: "monokai",
    name: "Monokai",
    dark: true,
    bg: "#272822",
    fg: "#f8f8f2",
    gutterFg: "#90908a",
    gutterActive: "#c2c2bf",
    activeLine: "#3e3d32",
    selection: "#49483e",
    cursor: "#f8f8f0",
    panel: "#1e1f1c",
    panelSelected: "#414339",
    panelSelectedFg: "#ffffff",
    syntax: { keyword: "#f92672", string: "#e6db74", number: "#ae81ff", comment: "#88846f", fn: "#a6e22e", def: "#a6e22e", variable: "#f8f8f2", operator: "#f92672", type: "#66d9ef", builtin: "#66d9ef", invalid: "#f44747", typeItalic: true },
    chrome: { tabBar: "#1e1f1c", tabActive: "#272822", tabAccent: "#f92672", fg: "#f8f8f2", muted: "#90908a", status: "#414339", statusFg: "#f8f8f2", border: "#414339" },
  }),
  build({
    id: "dracula",
    name: "Dracula",
    dark: true,
    bg: "#282a36",
    fg: "#f8f8f2",
    gutterFg: "#6272a4",
    gutterActive: "#f8f8f2",
    activeLine: "#44475a75",
    selection: "#44475a",
    cursor: "#f8f8f2",
    panel: "#21222c",
    panelSelected: "#44475a",
    panelSelectedFg: "#f8f8f2",
    syntax: { keyword: "#ff79c6", string: "#f1fa8c", number: "#bd93f9", comment: "#6272a4", fn: "#50fa7b", def: "#50fa7b", variable: "#f8f8f2", operator: "#ff79c6", type: "#8be9fd", builtin: "#8be9fd", invalid: "#ff5555", typeItalic: true },
    chrome: { tabBar: "#191a21", tabActive: "#282a36", tabAccent: "#bd93f9", fg: "#f8f8f2", muted: "#6272a4", status: "#191a21", statusFg: "#f8f8f2", border: "#191a21" },
  }),
  build({
    id: "solarized-light",
    name: "Solarized Light",
    dark: false,
    bg: "#fdf6e3",
    fg: "#586e75",
    gutterFg: "#93a1a1",
    gutterActive: "#586e75",
    activeLine: "#eee8d5",
    selection: "#e3dcc6",
    cursor: "#657b83",
    panel: "#eee8d5",
    panelSelected: "#d6cdb2",
    panelSelectedFg: "#073642",
    syntax: { keyword: "#859900", string: "#2aa198", number: "#d33682", comment: "#93a1a1", fn: "#268bd2", def: "#268bd2", variable: "#586e75", operator: "#657b83", type: "#b58900", builtin: "#cb4b16", invalid: "#dc322f" },
    chrome: { tabBar: "#eee8d5", tabActive: "#fdf6e3", tabAccent: "#b58900", fg: "#586e75", muted: "#93a1a1", status: "#eee8d5", statusFg: "#586e75", border: "#ddd6c1" },
  }),
];

export const THEME_BY_ID: Record<string, EditorTheme> = Object.fromEntries(EDITOR_THEMES.map((th) => [th.id, th]));

export function editorTheme(id: string): EditorTheme {
  return THEME_BY_ID[id] ?? EDITOR_THEMES[0];
}
