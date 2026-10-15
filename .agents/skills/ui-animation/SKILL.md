---
name: ui-animation
description: Builds, reviews, and measures UI motion, including springs, gestures, scroll effects, curve fitting from recordings, and sparse interface sound. Use when asked to "add animation", "match this easing", "reverse engineer this motion", "add a click sound", or find animation opportunities.
---

# UI Animation Skill

- **IS:** designing, implementing, reviewing, debugging UI motion (springs, gestures, drag, easing, CSS transitions, keyframes, Motion), sweeping an interface for the moments that would genuinely benefit from motion, measuring motion from a recording to emit code plus a handoff spec, naming a described motion effect, and gating sparse interface sound.
- **IS NOT:** choosing overall visual direction, palettes, or typography (use `frontend-design` or `ui-ux-pro-max`), or auditing static page layout.

## Core Rules

1. **Animate for feedback, orientation, continuity, or deliberate delight.** If it's just "it looks cool" and the user sees it often, don't.
2. **Keep keyboard focus and repeated navigation immediate.** A state transition may animate if focus and task completion do not wait for it.
3. **Prefer CSS transitions for interruptible UI:** keyframes restart from zero on interruption, transitions retarget. Use keyframes only for predetermined sequences.
4. **Implementation priority:** CSS transitions > WAAPI > CSS keyframes > JS (`requestAnimationFrame`); under load CSS stays smooth while JS drops frames.
5. **Asymmetric timing:** occasional interactions can enter slightly slower, exit fast. High-frequency ephemeral UI (hover highlights, popovers, panel toggles) inverts this: enter instantly (0ms), exit with a brief fade (100-150ms) so the action feels immediate.
6. **Tappable controls press on `:active` at 0ms** and set `touch-action: manipulation`.
7. **Use `@starting-style` for DOM entry;** fall back to a `data-mounted` attribute where unsupported.
8. **A small `filter: blur(2px)` hides rough crossfades** between swapped content.

## Motion Design Principles

- **Continuity over teleportation.** Elements visible in both states transition in place; expand from where elements sit rather than fading in a new instance. Never duplicate a persistent element or hard-cut between views that share components; hard cuts lose spatial context.
- **Directional motion matches position.** Tab and carousel transitions animate in the direction matching spatial layout (left-to-right forward, right-to-left back).
- **Emerge from the trigger.** Overlays, trays, and panels animate outward from the element that opened them; generic centre-screen entrances break spatial orientation.
- **Confirm in place, not in a corner.** An action's result belongs on the control that caused it: the button becomes "Copiado", holds, and reverts. Reserve corner toasts for results with no on-screen origin.
- **Animate paired states together.** If open animates, close animates. If hover has motion, focus and pressed states get equivalent feedback.
- **Delight scales inversely with frequency.** Rarer interactions get more personality; high-frequency actions must be invisible.
- **Motion enhances perceived speed.** Smooth transitions feel faster than hard cuts, even at identical load times.

## What to Animate

- Movement: `transform` and `opacity` only; they skip layout and paint.
- State feedback: `color`, `background-color`, and `opacity` are acceptable.
- Never animate layout properties (`width`, `height`, `top`, `left`); they trigger layout recalc every frame.
- Never use `transition: all`; it animates unintended properties and silently adopts future ones. List them explicitly.
- SVG: apply transforms on a `<g>` wrapper with `transform-box: fill-box; transform-origin: center`.
- Disable transitions during theme switches (`[data-theme-switching] * { transition: none !important }`).

## Easing Defaults

| Element | Duration | Easing |
|---|---|---|
| Button press feedback | 100-160ms | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Tooltips, small popovers | 125-200ms | `ease-out` or enter curve |
| Dropdowns, selects | 150-250ms | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Modals, drawers | 200-350ms | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Move/slide on screen | 200-300ms | `cubic-bezier(0.25, 1, 0.5, 1)` |
| Drag & drop release | 180-260ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
