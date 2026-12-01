---
title: "Page Shell"
status: stable
last_updated: 2026-11-22
styling: "../styling/page-shell-styling.md"
component: "src/components/ds/Page.tsx"
---

## Overview

Every page uses the same shell: side navigation, top bar, then StandardPage with a PageHeader and content. Secondary context, like a requisition summary, opens in a [Side Sheet](side-sheet.md).

- Also known as: App shell, layout, StandardPage
- Import: `import { StandardPage, PageHeader, PageContainer, Card } from "../components/ds"`

## When to use

- Every routed page

Don't use it:

- Custom page wrappers with their own padding
- Sticky behavior baked into components — the layout decides

## Variants

| Variant | Description |
| --- | --- |
| **Standard** | Header + content in a 1400px container (`width="form"`: 960px, for form pages) |
| **Card** | Titled content section |

## Anatomy

| Part | Description |
| --- | --- |
| Side nav | 64px icon rail, role-filtered. A toggle at the top expands it to 232px with labels; the choice is remembered |
| Top bar | 52px, account menu with role switcher |
| Page header | Breadcrumb or back link, Title Case title, actions. No subhead; the title and actions sit on one row, vertically centered |
| Container | 28px top, 24px side padding |

## Behavior

- Single column by default; two columns only for short related fields
- Primary action sits near the content it submits
- The nav toggle sets aria-expanded and switches between "Expand navigation" and "Collapse navigation"; collapsed items keep their names as aria-labels and tooltips
- The side nav becomes a top row below 640px

## Accessibility

- Skip link to main content
- <nav> landmarks with labels
- One h1 per page

## Content

Sentence case unless noted. Be specific.

| ✅ Do | ❌ Don't |
| --- | --- |
| Find Candidates | find candidates |

## Related

- [In Page Navigation](in-page-navigation.md)

## Changelog

| Date | Author | Change |
| --- | --- | --- |
| 2026-11-22 | Mick Bailey | Initial version |

## Form page

A form that creates a record uses this layout:

1. `PageHeader` with Cancel (secondary) and the primary action at the top right, on the title line
2. A column of `Card` panels, one per topic, 24px apart
3. `StickyBar` repeating the buttons once the title scrolls away

Panels hold related questions only. Required fields are marked, and a failed submit shows every error and focuses the first. Examples: New activity and New requisition.

## Sticky bar

`StickyBar` is a bar that slides in at the top once the page title scrolls out of view. It holds the page title and the page's actions, so they stay in reach on a long page. The account page uses it for the team and **New activity**; forms use it for **Cancel** (secondary) and **Submit** or **Save** (primary).

```tsx
<StickyBar title="New activity" watchId="new-activity-title">
  <Button variant="secondary" onClick={cancel}>Cancel</Button>
  <Button variant="primary" type="submit" form="new-activity-form">Submit</Button>
</StickyBar>
<PageHeader title="New activity" titleId="new-activity-title" />
```

- Give `PageHeader` a `titleId` and pass the same id as `watchId`.
- A Submit button outside the `<form>` needs `form="<form id>"`.
- The page header holds the same buttons at the top right, on the title's line. Don't repeat them at the bottom of the form.
- The bar's content stays inside the 1400px grid, aligned with the page.
- `meta` adds context after the title, such as a candidate's email and phone on New activity (the bar then shows the candidate's name as its title). It is hidden below 640px.
- For a form that creates something with a title, pass what the user typed as `title` (`title={jobTitle.trim() || "New requisition"}`).
| 2026-11-28 | Mick Bailey | Form page layout; actions at the top right; sticky bar stays in the 1400px grid and shows the typed title |
