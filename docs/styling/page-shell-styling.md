---
title: "Page Shell — styling and implementation"
status: stable
last_updated: 2026-11-22
parent: "../components/page-shell.md"
---

# Page Shell — styling and implementation

Visual specs and usage. Rules live in [Page Shell](../components/page-shell.md). CSS: `design-system/css/components.css`. React: `src/components/ds/Page.tsx`.

## Dimensions

| Property | Value |
| --- | --- |
| Side nav | 64px collapsed · 232px expanded (`--otto-sidenav-expanded`); add `.otto-app--nav-expanded` to `.otto-app` |
| Top bar | 52px |
| Max content width | 1400px; 960px with `width="form"` (the sticky bar takes the same `width`) |
| Sticky bar | 64px tall; content padded to align with the 1400px grid (`max(24px, (100% - 1400px) / 2 + 24px)`); background and shadow span the full width |
| Form page panels | `Card`s 24px apart |

## Tokens

- `--otto-sidenav`
- `--otto-topbar`

Never hard-code a color or size; add a token to `tokens.css` instead.

## Usage

```tsx
<StandardPage header={<PageHeader title="Candidates" actions={<Button variant="primary" icon="add">New candidate</Button>} />}>
  …
</StandardPage>
```

## Changelog

| Date | Author | Change |
| --- | --- | --- |
| 2026-11-22 | Mick Bailey | Initial version |
| 2026-11-28 | Mick Bailey | Sticky bar width; form page panel spacing |
