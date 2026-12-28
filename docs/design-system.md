# AgentTrace Dashboard Design System

AgentTrace is a local-first forensic debugger. Its interface should feel calm, precise, and trustworthy under dense operational data. Decoration must never compete with status, severity, or the execution path being investigated.

## Principles

1. **Restrained brand color.** Cyan is the single primary accent. Teal, amber, violet, and red are reserved for status or clearly labelled data categories.
2. **Scanability over novelty.** Use consistent page headers, toolbars, tables, cards, and inspector layouts. Avoid asymmetry, overlap, decorative textures, and display typography in operational views.
3. **Progressive disclosure.** Show aggregate health first, then sessions and traces, then spans, events, and redacted attributes.
4. **Explicit states.** Loading, empty, stale, partial, offline, and error states must look and read differently.
5. **Immediate feedback.** Search, filtering, refresh, copying, selection, and destructive actions acknowledge the user's action immediately.
6. **Verify visually.** Check desktop and mobile screenshots with seeded data before publishing dashboard changes.

## Tokens

| Token | Value | Use |
|---|---|---|
| `--at-bg` | `#070b12` | Application background |
| `--at-surface` | `#0d1522` | Cards and panels |
| `--at-surface-2` | `#111c2d` | Raised secondary surfaces |
| `--at-text` | `#e6edf7` | Primary text |
| `--at-muted` | `#a3b3c7` | Secondary text |
| `--at-accent` | `#22d3ee` | Brand, focus, primary action |
| `--at-danger` | `#fb7185` | Error and destructive emphasis |
| `--at-border` | `rgba(148, 163, 184, 0.16)` | Default borders |
| `--at-border-strong` | `rgba(148, 163, 184, 0.3)` | Empty states and stronger separation |

Token changes must preserve WCAG 2.1 AA contrast: at least 4.5:1 for normal text and 3:1 for large text and essential UI indicators. Do not introduce a muted-text color below the current `--at-muted` lightness on the dark background without measuring it.

## Typography

- Sans: Inter with system fallbacks.
- Monospace: JetBrains Mono with system fallbacks, reserved for IDs, timestamps in raw form, commands, and payloads.
- Each view has one `h1` from `PageHeader`. Section headings use `h2`; visual size is controlled separately from heading order.
- Eyebrow labels are short, uppercase, and cyan. They identify the workflow area, not decoration.
- Numeric metrics use tabular figures.

## Layout and density

- Maximum content width: 1440px.
- Desktop page padding: fluid up to 36px. Mobile: 14px horizontal padding.
- Navigation is grouped as Observe, Investigate, and System, with live counts where the count helps triage.
- Tables use server-side search and pagination, sticky conceptual context in the toolbar, copyable IDs, formatted UTC timestamps, and a screen-reader caption.
- The span inspector is sticky on desktop and static on mobile.
- Fixed or sticky elements must not obscure content at 390px width.

## Components

Shared primitives live in `apps/dashboard/src/components/ui.tsx`:

- `PageHeader` for the single page heading, description, and actions.
- `MetricCard` for labelled aggregate values with an explicit tone variant.
- `StatusBadge` for status text plus a decorative dot; status is never communicated by color alone.
- `EmptyState` for actionable no-data states.
- `PaginationControls` for labelled pagination with live result counts.
- `FilterChip` for removable active filters.
- `IdText` for truncated, copyable identifiers with copied feedback.

Prefer explicit variants and composition over accumulating boolean props. Add a shared primitive only when at least two views need the same behavior; page-specific composition stays in the page.

## Accessibility checklist

- Skip link targets the main content.
- Keyboard focus is always visible with a 2px cyan outline and offset.
- Primary buttons are at least 36px high; icon buttons are at least 28px; inputs are at least 40px; navigation rows are at least 42px.
- Search, filter, pagination, copy, clear, and delete controls have accessible names.
- Result counts and refresh timestamps use polite live regions.
- Loading regions expose `aria-busy` and a status label.
- Progress and ring visualizations have text equivalents or accessible labels.
- Span waterfall selection supports Tab to enter the selected span, Arrow Up/Down to move, and Home/End to jump.
- Motion is limited to short transitions and disabled under `prefers-reduced-motion`.
- Forced-colors mode preserves focus and panel boundaries.
- Destructive session deletion requires a confirmation modal naming the exact session.

## Performance rules

- Overview is the eager landing view. Projects, Sessions, Traces, Trace Detail, Intelligence, and Settings are lazy-loaded route chunks.
- Do not add a charting or icon library for a single visualization when Mantine progress, ring, table, and badge primitives are sufficient.
- Keep named imports so tree-shaking and route splitting remain effective.
- Watch the production build output after dashboard changes. Investigate any chunk that grows past Vite's 500 kB warning threshold instead of raising the threshold to hide it.
- Avoid rerendering dense tables for unrelated overview-count updates; keep live summary state in the shell and page data in the page.

## Page-specific guidance

### Overview

Lead with core, storage, and redaction health; then aggregate metrics; then composition and investigation shortcuts. Show the last successful refresh time so stale data is visible.

### Tables

Keep search and filters in one toolbar. Preserve the active project or session filter as a removable chip. Empty states explain how data gets into AgentTrace or how to change the query.

### Trace detail

The waterfall communicates hierarchy through indentation, status text, event counts, and selection state. The inspector shows redacted attributes exactly as stored and offers copy feedback.

### Intelligence

Repeated commands and failure categories use bars plus exact counts. Duration values are formatted for humans while timed-event counts explain the sample size.

### Settings

Privacy posture is presented as factual cards. Retention deletion is visually separated as a danger zone and confirmed before execution.

### Live stream

The Live view merges redacted events from every project into one newest-ingested-first stream. It polls every two seconds, can be paused, highlights newly arrived events without moving focus, and keeps project, category, and text filters visible. Status is communicated with text and icons as well as color, and every row can drill into its trace waterfall.

## Review process

For dashboard changes:

1. Run typecheck, tests, and the production build.
2. Capture seeded desktop and mobile screenshots with device emulation.
3. Measure `innerWidth` and `scrollWidth`; horizontal page overflow is a failure.
4. Tab through navigation, search, table actions, pagination, and span selection.
5. Check loading, empty, offline, and error states.
6. Update this document when tokens, density, status semantics, or shared component behavior change.
