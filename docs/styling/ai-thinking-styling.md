---
title: "AI Thinking styling"
last_updated: 2026-12-04
component: "../components/ai-thinking.md"
---

## Colors

| Part | Token |
| --- | --- |
| Background | the sheet's `--otto-surface-800` |
| Blue waves (top, bottom, diagonal) | `--otto-accent-200` |
| Teal waves (left, right) | `--otto-accent-800` |

The gradients use per-stop alpha (relative color syntax on these tokens). This is the one deliberate exception to the no-tint rule, and it is only for this decoration.

## Waves

| Gradient | Size on a 262 x 350 reference | Peak alpha | Travel |
| --- | --- | --- | --- |
| Top / bottom | 400 x 164 | .78 / .68 | 48px along the edge |
| Right / left | 164 x 480 | .90 / .85 | 66px along the edge |
| Diagonal (53 degrees) | 520 x 190 | .43 | 36px, 48px |

Edge cycle 2.53s, neighbors a quarter-cycle apart; diagonal cycle 2.94s. Sizes and travel are percentages, so they scale with the sheet.
