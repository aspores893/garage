# UI overhaul mockups

These are phone mockups (390 × 844 pt) of the screens in [UI-OVERHAUL-PLAN.md](../UI-OVERHAUL-PLAN.md). They show layout and hierarchy, not final styling.

Round 3 (whole-journey simplification, 16 frames in `renders-r3/`): [ROUND-3.md](ROUND-3.md).

```
source ~/.local/share/homebase-garage-tools/env.sh
node docs/ui-mockups/build.mjs      # writes docs/ui-mockups/renders/*.png
```

The renders embed locally cached reference photos and a manual page (`.cache/tguide-p49.png`, rendered from the cached PDF with pdf.js), so `renders/` and `.cache/` are gitignored. Never commit or share the PNGs. The source files (`build.mjs`, `mockups.css`) only reference those local paths.

Most text in the frames is real: due reasons, sources, step titles, checklists, specs and history rows. The following are placeholders:

- inventory quantities ("Have 5 qt", "Need 1") and tool ownership
- tire readings, "Last" values and the right-front finding
- the paused-session time
- the CR-V "+2"

## Layout rules

| Rule | Value |
|---|---|
| Margins and grid | 16 px side margins, 8 pt spacing (4 px for tight label gaps). Lists run edge to edge with hairline dividers, not cards. |
| Tinted surfaces | One per screen at most: the resume panel, a selected corner, or the current step in the step list. |
| Top bar | Primary screens: 52 px with the 22/700 title. Task screens: 56 px with back or close (48 px target), title 18/650, optional subtitle 13 px. |
| Bottom slot | Exactly one: the tab bar (Garage, History, Library) on primary screens, or the action bar on task screens, never both. The action bar has a 56 px primary button and, in guided work, a 56 px square Back. The button label names the next step. |
| Focus mode | Guided steps and the tire check use close instead of back, show "6 of 16" plus the step-list icon, have a 4 px progress line, and hide the tabs. |
| Type | Bundle and step titles 24–26/750. Row titles 16/600. Body 16. Area and section labels 13–14/650 in the secondary color, sentence case. Captions 13. Readings 24–32/800, tabular. |
| Targets | 48 px minimum. Checklist rows 50 px. Condition choices 44 px segments in a 48 px row. Plan rows 52 px. |
| Photos | Full-bleed at the top of the step. Amber ring (`#ffb300`, 4 px, dark outline) on the part, "1 / 5" count bottom-left, camera button (48 px, dark translucent) bottom-right, page dots below. |
| Safety | A single amber caution line under the step title. Never a banner. |
| Readings | The field starts empty, with "Last …" under it. Never prefilled. |
| Color | The current MUI palette (`src/ui/garage.tsx`), light and dark. Amber marks attention ("Due", "Need 1", "Watch"); green marks done or selected. |

## Frames

| # | Screen | What it decides |
|---|---|---|
| 01 | Home, Camry | Car switch with status, one reading line, the bundle summarized by area, one primary action. "Coming up" sits one tap away. |
| 02 | Home, CR-V without a Minder reading | The primary action asks for the Minder. Due items stay visible, with a secondary Plan. |
| 03 | Home, dark, paused session | A resume panel replaces the bundle, with the last done step, the next step and the paused time. |
| 04 | Plan | One-job chips on top, area-grouped checklist rows, the count on the button. |
| 05 | Task sheet | Why it's due and the source, with or without the guide, how it's done, Defer. Opens from any row. |
| 06 | Prepare | Lifting equipment, then tools and parts, with tap-to-mark "Have it" and stock status. |
| 07 | Guided step | Photo, title, caution, checklist, tools, Note and Photos. |
| 08 | Guided step with specs, dark | Fill amounts as large readings; the conditional dry-fill line stays small. |
| 09 | Step list sheet | Phases, done checks, the current step, Tools and specs, Review. |
| 10 | Tire corner | Corner strip, readings with "Last" values, the replace limit, placard shortcut, three-way condition choices, "How to check". |
| 11 | Review | Corner summary, findings first, OK and Not inspected collapsed, empty odometer, optional notes, Finish without a confirm dialog. |
| 12 | History | Car chip, filter chips, visits by year, Trends collapsed, Log work FAB. |
| 13 | Manual page viewer | Opens at the cited page zoomed to the item, with the cited line highlighted. Previous and next page; open the full PDF. |
| 14 | Step clip playing | Plays inline in the photo frame with captions; the checklist stays visible. See [STEP-VIDEO-PLAN.md](../STEP-VIDEO-PLAN.md). |
