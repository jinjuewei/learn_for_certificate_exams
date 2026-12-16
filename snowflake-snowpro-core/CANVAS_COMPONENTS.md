# grok/canvas components used by the SnowPro Core pages

The exported `.tsx` files are React modules that import only from `grok/canvas`,
a private component kit. To render them as static HTML, either (a) compile each
module with a small shim that re-exports the names below from `grok/canvas`
(for example with esbuild/Vite and an alias), then server-render it with
`react-dom/server`, or (b) hand-translate. Option (a) keeps the quizzes, the
mock-exam timer and the mind map interactive if the rendered pages are hydrated
on the client.

All pages are TSX with one `export default function ...()`. React hooks are
imported from `grok/canvas`, not from `react`. Some pages use the global
`JSX.Element` type. The pages use inline `style={{...}}` and raw HTML
(`<div>`, `<button>`, `<a>`, `<svg>`, `<pre>`) freely, so the shim only needs to
cover the kit components.

## Distinct imports (26)

| Import | Files | Props used | What it renders / does |
|---|---|---|---|
| `Page` | 60 | `title`, `summary`, `width` (always `"column"`) | Root wrapper. Shows the title as the page heading and the summary as a subtitle. `column` means a narrow reading column (about 720-800px), centred. Children are stacked vertically. |
| `Section` | 60 | `heading`, `caption`, `id`, `actions` | A titled block (`<section>`, heading as `<h2>`, optional muted caption). `id` is the anchor that TableOfContents links to. `actions` (hub mind map only) puts buttons on the right of the heading. |
| `Text` | 60 | children | A paragraph. |
| `Callout` | 60 | `tone` (`info`, `warning`), `lead` | A highlighted note box with a coloured left border/background by tone. `lead` is a bold prefix/title. |
| `LinkCards` | 60 | `links` (array of `{title, site?, href, detail?}`), `numbered` | A list of link cards. `site` is a small label such as "Course page" or "docs.snowflake.com". `numbered` adds 1..n numbering (hub study list). External docs links should open normally. |
| `Table` | 31 | `columns` (string[]), `rows` (array of cells), `align` (array of `"start"` etc.) | HTML table. A cell is a string or an object `{ text, tone }`, where tone colours the text (`success`, `warning`, `danger`). |
| `BulletList` | 31 | `items` | `<ul>`. Items are strings or inline nodes. |
| `NumberedList` | 22 | `items` | `<ol>`. |
| `TableOfContents` | 30 | `items` (`{label, id}[]`) | List of in-page anchor links (`#id`) to Section ids. |
| `Metrics` | 31 | `metrics` (`{value, label, detail?, tone?}[]`) | Row/grid of KPI tiles: big value, label, small detail, optional tone colour. |
| `Steps` | 1 | `steps` (`{title, detail}[]`) | Numbered vertical step list. `detail` may be JSX (for example a SqlBlock). |
| `Divider` | 1 | none | Horizontal rule. |
| `Diagram` | 30 | `direction` (always `"vertical"`), `nodes`, `edges` | Built-in flow diagram. Node: `{id, label, detail?, kind?: "box"|"decision"|"terminal"|"person", series?: 0|1|2}`. Edge: `{from, to, label?, dashed?}`. `series` picks a categorical colour for the accent. Render top-to-bottom. Only linear chains (one child per node) still use it, so a simple vertical chain layout is enough. Note: the kit stacks siblings when a rank is too wide, which is why branching trees were moved to RankedDiagram. |
| `computeDAGLayout` | 18 | function | Hierarchical layout helper used by the page-local `RankedDiagram`. Input `{nodes:[{id}], edges:[{from,to}], direction, nodeWidth, nodeHeight, rankGap, nodeGap, padding}`. Returns `{nodes:[{id,x,y,rank,order}], edges:[{from,to,sourceX,sourceY,targetX,targetY,isBackEdge}], ranks, width, height}`. Siblings of one rank share the same y in vertical mode. It is pure math, so it can be reimplemented (layered layout, for example like dagre) or bundled from a small DAG library. |
| `useGrokTheme` | 31 | hook | Returns theme tokens (below). A shim can return fixed light/dark values via `prefers-color-scheme`. |
| `Button` | 30 | `label`, `onClick`, `variant` (`"primary"`), `disabled` | Button. |
| `Select` | 30 | `label`, `value`, `onChange(value)`, `options` (`{value,label}[]`), `placeholder`, `disabled` | Single-choice dropdown, used for single-answer and true/false quiz questions. `onChange` receives the value string, not an event. |
| `Toggle` | 29 | `label`, `value` (boolean), `onChange(boolean)`, `disabled`, `key` | Checkbox/switch, used for multi-select quiz options. `onChange` receives the new boolean. |
| `Status` | 29 | `tone` (`success`, `danger`) | Small coloured status pill, with children as its text ("Correct" / "Incorrect"). |
| `Floating` | 29 | `edge` (`"bottom"`), `align` (`"end"`), `bar` | Sticky bar pinned to the bottom of the viewport, content aligned right. Holds the quiz Submit button. |
| `Input` | 1 | `label`, `value`, `onChange(value)`, `type` (`"number"`) | Labelled text input (lesson 1.3 credit calculator). `onChange` receives the string value. |
| `Checklist` | 1 | `items` (`{text, done, meta?}[]`) | Read-only checklist with tick/empty markers. The reader cannot change it (hub module checklist). |
| `Rows` | 1 | `rows` (`{lead?, title, detail?, meta?, status?: {label, tone}}[]`) | Vertical list of rows: optional lead label, title, detail, meta text, status pill (hub weak spots and upcoming). |
| `useState`, `useMemo`, `useEffect` | 31 / 47 / 1 | React hooks | Re-export from `react`. `useEffect` is only in the mock exam (timer). |

Not imported from the kit, but defined inside the pages:
- `SqlBlock` is a local component in each lesson. It renders `<pre>` with monospace font, subtle background, border, and horizontal scroll. Children are a single string. It is also used for ASCII diagrams.
- `RankedDiagram` is a local SVG component (18 lessons) built on `computeDAGLayout`. It draws boxes with an accent bar, wrapped label/detail text, and bus connectors. It uses an SVG `viewBox` with `width="100%"` so it scales to the column while keeping siblings on one row. It needs no shim beyond `computeDAGLayout` and `useGrokTheme`.
- The hub's `CourseMindMap` is local. It is a collapsible tree built from `<button>`, `<a>` and `useState`, with Expand all / Collapse all buttons.

## Theme tokens used

`theme.bg.subtle`, `theme.bg.elevated`,
`theme.border.subtle`, `theme.border.default`, `theme.border.strong`,
`theme.text.primary`, `theme.text.secondary`, `theme.text.tertiary`, `theme.text.accent`,
`theme.font.family`, `theme.font.mono`, `theme.font.code.fontSize`, `theme.font.code.lineHeight`,
`theme.font.subtext.fontSize`, `theme.font.subtext.lineHeight`, `theme.font.caption.fontSize`,
`theme.font.heading3.fontSize`, `theme.font.heading3.lineHeight`,
`theme.weight.medium`, `theme.weight.semibold`,
`theme.radius.md`, `theme.radius.lg`,
`theme.dataviz.categorical` (array of colours, indexed by `series`), `theme.dataviz.other`.

## Cross-page links

Links between course pages are absolute canvas URLs of the form

```
https://cursor.com/canvas/store-6672ac9e-25f9-4e59-bfdf-c521b5b0a4ab/<canvas_id>
```

They appear either inline in `href: "..."` / `href="..."` or through constants
such as `const HUB = "..."`, `const LESSON = "..."`, `const QUIZ = "..."`,
`const LESSON_14 = "..."`. The hub mind map stores them as `href` fields in its
`COURSE_TREE` data. All 261 canvas URLs use that one store.

To rewrite them, map `<canvas_id>` to an output file using `manifest.json`
(`canvas_id` to `file`, turning `pages/NN-....tsx` into `NN-....html`), and
replace the whole URL with the relative HTML path. Any canvas URL whose id is
not in the manifest should be left alone or pointed at the hub. Links to
docs.snowflake.com, learn.snowflake.com and app.snowflake.com are external and
stay unchanged.

## Navigation order

`manifest.json` gives `prev_id` / `next_id` in reading order: hub, then for each
lesson its quiz (when one exists), then the next lesson, ending with the Final
Mock Exam. Lessons 1.1 and 1.2 have no quiz Page. Lessons 1.1 and 1.2 were
practised in chat.

## Quiz behaviour to preserve

- Each quiz has 10 questions. Kinds are `single`, `multi` and `tf`.
- Answers stay hidden until Submit, which sits in the Floating bar and is disabled until every question is answered.
- After submitting, each question shows a Status pill, the correct answer and an explanation.
- A Reset button clears the answers.
- The Final Mock Exam has 100 questions, an optional 115-minute countdown (`useEffect`), a per-domain breakdown, and a scaled pass mark of 750/1000.
- Quiz state lives only in component state (`useState`). Nothing is persisted.
