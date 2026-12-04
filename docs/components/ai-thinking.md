---
title: "AI Thinking"
status: stable
last_updated: 2026-12-04
styling: "../styling/ai-thinking-styling.md"
component: "src/components/ds/AiThinking.tsx"
---

## Overview

Shows that content is being generated: shoreline-like gradient waves behind a side sheet, "Thinking…", then the answer arriving word by word.

- Import: `import { AiWaves, AiThinking, useSimulatedAnswer, wordReveal } from "../components/ds"`

## When to use

- AI-written content that takes a few seconds to appear, such as the requisition summary and screening questions on New activity
- Not for ordinary loading, saving or navigation

## Usage

- Pass `<AiWaves />` as the sheet's `backdrop` and set `motion` on the `SideSheet`
- Show real data (title, client, team) straight away; only the generated part waits
- Keep the AI disclosure notice with the finished answer
- `useSimulatedAnswer` runs the prototype timeline. With a real request, drive the phases from the response instead
- Leave the sheet open when the answer finishes, so it can be read. The user closes it

## Timeline

| Time | Event |
| --- | --- |
| 0 to 0.5s | Sheet slides in with a slight overshoot and pushes the page aside |
| 0.14 to 0.48s | Waves fade in |
| 0.37s | "Thinking…" appears |
| 3.12 to 3.45s | "Thinking…" fades out |
| 3.45 to 4.31s | Answer appears word by word |
| 3.67 to 4.25s | Waves fade away |

## Accessibility

- "Thinking…" is a status message; the waves are hidden from assistive technology
- Reduced motion: the gradients hold still and everything changes with simple fades
