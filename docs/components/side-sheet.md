---
title: "Side Sheet"
status: stable
last_updated: 2026-11-22
styling: "../styling/side-sheet-styling.md"
component: "src/components/ds/Overlay.tsx"
---

## Overview

A panel from the trailing edge for details or a secondary form without leaving the page.

- Also known as: Drawer, panel
- Import: `import { SideSheet } from "../components/ds"`

## When to use

- Viewing a record's details from a list
- Short edit forms tied to the current page

Don't use it:

- Primary, long forms — give them a page
- Stacking sheets on sheets

## Variants

| Variant | Description |
| --- | --- |
| **Regular** | 480px, full height. The default |
| **Large** | 960px (double regular), for content that needs room, e.g. a requisition summary with screening questions. Pass `size="large"` |

## Modes

| Mode | Description |
| --- | --- |
| **Coplanar** | Sits beside the page and pushes the content over. No scrim; the page stays usable. Use when there is space |
| **Elevated** | Floats over the page with a scrim and traps focus. Use when there is no space |

`mode="auto"` (the default) picks coplanar when the content would keep at least 600px beside the sheet, otherwise elevated. Don't force a mode unless there's a reason. A sheet that opens in response to the user's work, such as a requisition summary after attaching a requisition, can open itself when coplanar (`useSheetRoom`) and should only open when the user asks for it if elevated.

`motion` slides the sheet in and out with a slight overshoot, moving the page with it. `backdrop` takes decoration drawn behind the content, such as [AI Thinking](ai-thinking.md) waves. `bare` drops the header divider and lets the header scroll with the content.

## Anatomy

| Part | Description |
| --- | --- |
| Scrim | Covers the page |
| Header | Title and close |
| Body | Scrolls |
| Footer | Actions at the end |

## Behavior

- Slides in from the trailing edge
- Elevated: focus trapped; Escape and the scrim close it
- Coplanar: focus stays where it was; the close button (or Escape inside the sheet) closes it

## Accessibility

- Elevated: role="dialog" with aria-modal and aria-labelledby
- Coplanar: a complementary landmark (aside) labelled by its title

## Content

Sentence case unless noted. Be specific.

| ✅ Do | ❌ Don't |
| --- | --- |
| Embedded Systems Engineer, Fleet IoT | Details |

## Related

- [Dialog](dialog.md)
- [Data Table](data-table.md)

## Changelog

| Date | Author | Change |
| --- | --- | --- |
| 2026-11-22 | Mick Bailey | Initial version |
