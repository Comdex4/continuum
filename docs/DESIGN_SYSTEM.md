# Design system

Continuum should feel like a precision instrument, not a consumer app: a black field, white type, hairlines, monospaced labels, a serif for display, and one warm accent used sparingly. Information is dense but calm. Nothing bounces, glows for its own sake, or competes for attention.

## Principles

1. **Instrument, not dashboard.** Panels are ruled boxes with hairline borders, not rounded cards with shadows. Grids of panels share borders (a 1px gap over a line-coloured background).
2. **Type does the work.** Hierarchy comes from typeface and size, not colour or weight. Labels are small uppercase mono with wide tracking; headings are a light serif; body text is a neutral sans.
3. **One accent.** Amber (`--color-accent`) means *attention now*: reviews due, the next step on your path, the focus ring. It is never decoration.
4. **State is honest.** Mastery uses the same six-step glyph everywhere. AI output is marked as AI. Demonstration content is marked as such.
5. **Motion is information.** Transitions are short (150–250 ms) and only show change of state; the universe moves only when you move it, apart from a slow breathing marker on the next concept. `prefers-reduced-motion` disables animation.
6. **Keyboard first.** `⌘K` searches everything, `/` focuses local search, `Esc` closes, `Space` reveals a flashcard, `1–4` rate it, `⌘S` saves a note.

## Tokens

Defined with Tailwind 4 `@theme` in `src/app/globals.css`.

| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#000000` | Page |
| `--color-bg-1` / `-2` / `-3` | `#060708` / `#0b0c0f` / `#121418` | Raised surfaces, inputs, popovers |
| `--color-line` / `-2` / `-3` | white at 8% / 14% / 26% | Hairlines, input borders, emphasis borders |
| `--color-fg` | `#f2f1ee` | Primary text |
| `--color-fg-2` / `-3` / `-4` | `#a6a8ad` / `#6d7076` / `#45484d` | Body, secondary, faint |
| `--color-accent` | `#e8b47e` | Attention: due, next, focus |
| `--color-good` / `--color-bad` | `#a3cbb0` / `#dc8f80` | Correct / incorrect feedback only |
| `--color-cool` | `#9db6d4` | Secondary data series in instruments |
| `--font-sans` | Inter Variable | Body |
| `--font-serif` | Instrument Serif | Display headings (`.display`) |
| `--font-mono` | JetBrains Mono Variable | Labels, numbers, code (`.mono`, `.label`) |

Fonts are bundled with `@fontsource`, so the app makes no third-party font requests.

## Components

Utility classes in `globals.css` and a small set of React components; there is no external component library.

| Name | Where | Notes |
|---|---|---|
| `.label` | CSS | 10.5px mono, uppercase, 0.14em tracking, `fg-3` |
| `.display` | CSS | Serif display type for page and section titles |
| `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-sm` | CSS | Square-cornered mono buttons. Primary is inverted (light on dark). |
| `.field` | CSS | Inputs, textareas and selects: black, hairline border, focus brightens the border |
| `.chip`, `.chip-on` | CSS | Filters and tags |
| `.panel` | CSS | Hairline-bordered surface |
| `PageHeader` | `components/ui` | Eyebrow label, serif title, lede, optional actions |
| `Stat`, `Meter`, `Empty` | `components/ui` | Numeric readout, thin progress bar, empty state with a next action |
| `MasteryGlyph` | `components/MasteryGlyph` | Six-step ring glyph for mastery state, with an amber dot when due |
| `Markdown`, `Tex` | `components/` | Markdown with KaTeX and concept links; inline TeX |
| `Bars` | `components/dashboard` | Single-series column chart with tooltip and screen-reader table |
| `SimFrame` | `components/sims` | Instrument frame: title, prediction gate, controls, readouts, assumptions |

## Mastery encoding

| State | Glyph (pie fill) | Universe star |
|---|---|---|
| Unseen | dashed empty ring | hollow ring, faint |
| Introduced | ~12% | dim point |
| Developing | ~35% | brighter |
| Familiar | ~55% | bright |
| Proficient | ~80% | bright with short spikes |
| Mastered | full | brightest, longer spikes |
| Due for review | amber ring | amber, gently pulsing |

Star brightness is additionally scaled by predicted recall, so knowledge you are forgetting visibly dims.

## Charts

Following the dataviz guidance used throughout: one hue per series, thin marks, recessive axes, direct labels instead of a legend for single series, a hover tooltip on every mark, and an accessible table behind each chart.

## Accessibility

Text contrast for body copy (`fg-2` on black) exceeds WCAG AA. Every interactive control is a real button or link with a visible focus ring (amber outline). The universe has a full list-view equivalent at `/concepts`. Charts include screen-reader tables. Simulations expose their parameters as labelled range inputs.

## Light theme

A light theme is planned. Colours are referenced through tokens almost everywhere, so it is a second token set rather than per-component overrides; the three.js universe and the simulations use their own shader colours and will need a light palette of their own.
