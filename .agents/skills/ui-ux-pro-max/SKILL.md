---
name: ui-ux-pro-max
description: AI-powered design intelligence with 79 UI styles, 192 color palettes, 74 font pairings, 119 UX guidelines, and 25 chart types across 22 tech stacks. Guides accessible, professional layouts, spacing, and interaction hierarchy.
---

# UI/UX Pro Max Skill

AI skill that provides design intelligence for building professional UI/UX, avoiding generic templates, and adhering to strict accessibility and visual balance rules.

## Core Pillars

1. **Design System & Intentional Palette:**
   - 4 to 6 deliberate tokens (base paper/background, primary ink/text, engraved/brand accent, subtle border, state colors).
   - Strict contrast ratio (WCAG AA ≥ 4.5:1 for normal text, 3:1 for large text and UI components).
   - Clean dark and light mode harmony without washed-out grays.

2. **Typography & Readability Hierarchy:**
   - Clear type scale: 11px-12px (only for technical IDs or timestamps), 14px-15px (secondary details), 16px-18px (comfortable body readability), 20px-24px (card/column titles), 28px-36px (view headers).
   - Generous line-height (`1.5` to `1.6` for body text) and max line length < 80 characters.
   - High legibility: high contrast, crisp font rendering (`subpixel-antialiased`).

3. **Information Density & Uncluttered Layout:**
   - Prioritize primary tasks: hide secondary telemetry behind clean toggles or detail drawers.
   - Avoid walls of text: replace descriptive boilerplate with crisp stats, status badges, and intuitive icons.
   - Generous whitespace around actionable targets (cards, buttons, rows) to eliminate visual fatigue.

4. **Component Usability & States:**
   - Interactive elements must have clear Default, Hover, Active, Focus, and Disabled states.
   - Minimum touch/click target size: 44×44px on mobile, 36×36px on desktop.
   - Touch feedback: instant active state (`0ms`), smooth hover transitions (`120ms-180ms`).

5. **Pre-Delivery Checklist:**
   - [ ] No tiny illegible fonts (< 13px) for primary information.
   - [ ] No walls of generic explanatory text.
   - [ ] Columns and containers have clean scrolling or viewport fit without awkward horizontal leaks.
   - [ ] Drag-and-drop feedback is immediate with clear drop indicators.
   - [ ] Color is not the sole conveyor of information (use text labels, icons, shapes alongside color).
